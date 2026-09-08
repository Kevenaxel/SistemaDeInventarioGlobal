import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'

dotenv.config()

const app = express()
const prisma = new PrismaClient()
const PORT = process.env.PORT || 3000
const JWT_SECRET = process.env.JWT_SECRET || 'globalpos_super_secret_jwt_2026'

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}))
app.use(express.json())

// --- GARANTIZAR EMPRESA Y REGISTROS BASE OBLIGATORIOS ---
async function ensureBaseEntities(targetCompanyId = null) {
  let company
  if (targetCompanyId) {
    company = await prisma.company.findUnique({ where: { id: targetCompanyId } })
  }
  if (!company) {
    company = await prisma.company.findFirst()
  }
  if (!company) {
    company = await prisma.company.create({
      data: {
        name: 'Comercio General',
        phone: '2660-0000'
      }
    })
  }

  let category = await prisma.category.findFirst({
    where: { companyId: company.id }
  })
  if (!category) {
    category = await prisma.category.create({
      data: {
        name: 'General',
        companyId: company.id
      }
    })
  }

  let branch = await prisma.branch.findFirst({
    where: { companyId: company.id }
  })
  if (!branch) {
    branch = await prisma.branch.create({
      data: {
        name: 'Sucursal Central',
        companyId: company.id
      }
    })
  }

  let user = await prisma.user.findFirst({
    where: { companyId: company.id }
  })
  if (!user) {
    const hashedPassword = await bcrypt.hash('admin123', 10)
    user = await prisma.user.create({
      data: {
        name: 'Administrador',
        email: 'admin@globalpos.com',
        password: hashedPassword,
        role: 'ADMIN',
        companyId: company.id
      }
    })
  }

  return { company, category, branch, user }
}

const getAuthContext = (req) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]
  if (!token) return null
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch {
    return null
  }
}

// ==========================================
// 1. AUTENTICACIÓN
// ==========================================

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ error: 'Correo y contraseña requeridos' })
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { company: true }
    })

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Credenciales inválidas' })
    }

    const isMatch = user.password.startsWith('$2')
      ? await bcrypt.compare(password, user.password)
      : user.password === password

    if (!isMatch) {
      return res.status(401).json({ error: 'Credenciales inválidas' })
    }

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId
      },
      JWT_SECRET,
      { expiresIn: '12h' }
    )

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        businessName: user.company?.name || 'Comercio General'
      }
    })
  } catch (error) {
    console.error('Error en login:', error)
    res.status(500).json({ error: 'Error interno en autenticación' })
  }
})

app.post('/api/auth/register', async (req, res) => {
  try {
    const { businessName, adminName, email, password } = req.body
    if (!businessName || !email || !password) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios' })
    }

    const existing = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } })
    if (existing) {
      return res.status(400).json({ error: 'El correo electrónico ya se encuentra registrado' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const result = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: { name: businessName.trim() }
      })

      const branch = await tx.branch.create({
        data: { name: 'Sucursal Principal', companyId: company.id }
      })

      await tx.category.create({
        data: { name: 'General', companyId: company.id }
      })

      const user = await tx.user.create({
        data: {
          name: adminName ? adminName.trim() : 'Administrador',
          email: email.trim().toLowerCase(),
          password: hashedPassword,
          role: 'ADMIN',
          companyId: company.id
        }
      })

      return { company, user, branch }
    })

    const token = jwt.sign(
      {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        companyId: result.company.id
      },
      JWT_SECRET,
      { expiresIn: '12h' }
    )

    res.status(201).json({
      token,
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        companyId: result.company.id,
        businessName: result.company.name
      }
    })
  } catch (error) {
    console.error('Error en registro:', error)
    res.status(500).json({ error: 'No se pudo crear la empresa' })
  }
})

// ==========================================
// 2. PRODUCTOS & STOCK
// ==========================================

app.get('/api/products', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const companyFilter = auth?.companyId ? { companyId: auth.companyId } : {}
    const { search } = req.query

    const where = {
      ...companyFilter,
      isActive: true,
      ...(search ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { code: { contains: search, mode: 'insensitive' } },
          { barcode: { contains: search, mode: 'insensitive' } }
        ]
      } : {})
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        inventories: true
      },
      orderBy: { id: 'desc' }
    })

    const formatted = products.map(p => ({
      ...p,
      stock: p.inventories.reduce((acc, inv) => acc + inv.quantity, 0)
    }))

    res.json(formatted)
  } catch (error) {
    console.error('Error al consultar productos:', error)
    res.json([])
  }
})

app.post('/api/products', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const { company, category, branch } = await ensureBaseEntities(auth?.companyId)

    const {
      code,
      barcode,
      name,
      purchasePrice,
      salePrice,
      wholesalePrice,
      stock,
      minStock,
      hasIva
    } = req.body

    const cleanBarcode = barcode && barcode.trim() !== '' ? barcode.trim() : null

    const product = await prisma.product.create({
      data: {
        code: code.trim(),
        barcode: cleanBarcode,
        name: name.trim(),
        purchasePrice: Number(purchasePrice || 0),
        salePrice: Number(salePrice || 0),
        wholesalePrice: wholesalePrice ? Number(wholesalePrice) : null,
        minStock: Number(minStock || 5),
        hasIva: Boolean(hasIva),
        categoryId: category.id,
        companyId: company.id
      }
    })

    const initialQty = Number(stock || 0)
    await prisma.inventory.create({
      data: {
        productId: product.id,
        branchId: branch.id,
        quantity: initialQty
      }
    })

    res.status(201).json({ ...product, stock: initialQty })
  } catch (error) {
    console.error('Error al guardar producto:', error)
    res.status(400).json({ error: error.message || 'Error al registrar producto' })
  }
})

// ==========================================
// 3. VENTAS & FACTURACIÓN (CON SOPORTE DE CRÉDITO)
// ==========================================

app.get('/api/sales', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const companyFilter = auth?.companyId ? { companyId: auth.companyId } : {}

    const sales = await prisma.sale.findMany({
      where: companyFilter,
      include: {
        customer: true,
        user: true,
        items: { include: { product: true } },
        credit: true
      },
      orderBy: { createdAt: 'desc' }
    })
    res.json(sales)
  } catch (error) {
    console.error('Error al consultar ventas:', error)
    res.json([])
  }
})

app.post('/api/sales', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const { company, branch, user } = await ensureBaseEntities(auth?.companyId)

    const { customerId, paymentMethod, discount, items, amountPaid, notes } = req.body

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'La venta debe contener al menos un producto' })
    }

    const subtotal = items.reduce((acc, it) => acc + (Number(it.unitPrice) * Number(it.quantity)), 0)
    const total = Math.max(0, subtotal - Number(discount || 0))
    const isCredit = paymentMethod === 'CREDIT'

    if (isCredit && !customerId) {
      return res.status(400).json({ error: 'Debe seleccionar un cliente para compras al crédito' })
    }

    const sale = await prisma.$transaction(async (tx) => {
      const createdSale = await tx.sale.create({
        data: {
          saleNumber: `VTA-${Date.now().toString().slice(-6)}`,
          customerId: customerId ? Number(customerId) : null,
          userId: auth?.id || user.id,
          branchId: branch.id,
          companyId: company.id,
          paymentMethod: paymentMethod || 'CASH',
          subtotal,
          total,
          discount: Number(discount || 0),
          amountPaid: isCredit ? 0 : Number(amountPaid || total),
          changeAmount: isCredit ? 0 : Math.max(0, Number(amountPaid || total) - total),
          notes: notes || '',
          items: {
            create: items.map(it => ({
              productId: Number(it.productId),
              quantity: Number(it.quantity),
              unitPrice: Number(it.unitPrice),
              subtotal: Number(it.unitPrice) * Number(it.quantity)
            }))
          }
        },
        include: {
          customer: true,
          items: true
        }
      })

      // Descontar inventario de la sucursal
      for (const it of items) {
        await tx.inventory.updateMany({
          where: { productId: Number(it.productId), branchId: branch.id },
          data: { quantity: { decrement: Number(it.quantity) } }
        })
      }

      // Si es crédito, registrar automáticamente en la tabla Credit
      if (isCredit) {
        await tx.credit.create({
          data: {
            saleId: createdSale.id,
            customerId: Number(customerId),
            totalAmount: total,
            amountPaid: 0.00,
            balance: total,
            status: 'PENDING',
            companyId: company.id
          }
        })
      }

      return createdSale
    })

    res.status(201).json(sale)
  } catch (error) {
    console.error('Error al procesar venta:', error)
    res.status(400).json({ error: error.message || 'Error al procesar venta' })
  }
})

// ==========================================
// 3.1. DESCARGA DE COMPROBANTE EN PDF (TICKET DE CAJA)
// ==========================================

app.get('/api/sales/:id/pdf', async (req, res) => {
  try {
    const rawId = req.params.id
    const saleId = isNaN(rawId) ? rawId : Number(rawId)

    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        customer: true,
        user: true,
        items: { include: { product: true } },
        company: true,
        branch: true
      }
    })

    if (!sale) {
      return res.status(404).json({ error: 'Venta no encontrada' })
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Ticket #${sale.saleNumber}</title>
        <style>
          body { font-family: 'Courier New', Courier, monospace; font-size: 12px; width: 300px; margin: 0 auto; padding: 10px; color: #000; }
          .center { text-align: center; }
          .bold { font-weight: bold; }
          .line { border-bottom: 1px dashed #000; margin: 8px 0; }
          table { width: 100%; border-collapse: collapse; }
          th, td { text-align: left; padding: 3px 0; font-size: 11px; }
          .right { text-align: right; }
        </style>
      </head>
      <body onload="window.print();">
        <div class="center">
          <div class="bold" style="font-size: 14px;">${sale.company?.name || 'GLOBAL POS'}</div>
          <div>${sale.branch?.name || 'Sucursal Central'}</div>
          <div>NIT/NRC: ${sale.company?.nrc || 'N/D'}</div>
        </div>
        <div class="line"></div>
        <div><strong>Factura:</strong> ${sale.saleNumber}</div>
        <div><strong>Fecha:</strong> ${new Date(sale.createdAt).toLocaleString('es-SV')}</div>
        <div><strong>Cliente:</strong> ${sale.customer?.name || 'Consumidor Final'}</div>
        <div><strong>Cajero:</strong> ${sale.user?.name || 'Sistema'}</div>
        <div class="line"></div>
        <table>
          <thead>
            <tr>
              <th>Cant Descripción</th>
              <th class="right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${sale.items.map(item => `
              <tr>
                <td colspan="2">${item.quantity}x ${item.product?.name || 'Articulo'}</td>
              </tr>
              <tr>
                <td>&nbsp;&nbsp;@$${Number(item.unitPrice).toFixed(2)}</td>
                <td class="right">$${Number(item.subtotal).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="line"></div>
        <table>
          <tr><td>SUBTOTAL:</td><td class="right">$${Number(sale.subtotal).toFixed(2)}</td></tr>
          ${Number(sale.discount) > 0 ? `<tr><td>DESCUENTO:</td><td class="right">-$${Number(sale.discount).toFixed(2)}</td></tr>` : ''}
          <tr class="bold" style="font-size: 13px;"><td>TOTAL A PAGAR:</td><td class="right">$${Number(sale.total).toFixed(2)}</td></tr>
          <tr><td>FORMA PAGO:</td><td class="right">${sale.paymentMethod}</td></tr>
          ${sale.paymentMethod === 'CASH' ? `
            <tr><td>EFECTIVO:</td><td class="right">$${Number(sale.amountPaid).toFixed(2)}</td></tr>
            <tr><td>CAMBIO:</td><td class="right">$${Number(sale.changeAmount).toFixed(2)}</td></tr>
          ` : ''}
        </table>
        <div class="line"></div>
        <div class="center">
          ¡Gracias por su compra!<br>
          Comprobante electrónico
        </div>
      </body>
      </html>
    `

    res.setHeader('Content-Type', 'text/html')
    res.send(htmlContent)
  } catch (error) {
    console.error('Error al generar PDF de venta:', error)
    res.status(500).json({ error: 'Error interno al generar el ticket' })
  }
})

// ==========================================
// 4. CLIENTES
// ==========================================

app.get('/api/customers', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const companyFilter = auth?.companyId ? { companyId: auth.companyId } : {}

    const customers = await prisma.customer.findMany({
      where: companyFilter,
      orderBy: { name: 'asc' }
    })
    res.json(customers)
  } catch {
    res.json([])
  }
})

app.post('/api/customers', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const { company } = await ensureBaseEntities(auth?.companyId)

    const customer = await prisma.customer.create({
      data: {
        name: req.body.name.trim(),
        phone: req.body.phone ? req.body.phone.trim() : null,
        email: req.body.email ? req.body.email.trim() : null,
        companyId: company.id
      }
    })
    res.status(201).json(customer)
  } catch {
    res.status(400).json({ error: 'Error al registrar cliente' })
  }
})

// ==========================================
// 5. CUENTAS POR COBRAR (CRÉDITOS / FIADOS)
// ==========================================

app.get('/api/credits', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const companyFilter = auth?.companyId ? { companyId: auth.companyId } : {}

    const credits = await prisma.credit.findMany({
      where: companyFilter,
      include: {
        customer: true,
        sale: true,
        payments: true
      },
      orderBy: { createdAt: 'desc' }
    })
    res.json(credits)
  } catch {
    res.json([])
  }
})

app.post('/api/credits/:id/pay', async (req, res) => {
  try {
    const creditId = Number(req.params.id)
    const { amount, paymentMethod } = req.body
    const payAmount = Number(amount || 0)

    if (payAmount <= 0) return res.status(400).json({ error: 'El monto a abonar debe ser mayor a 0' })

    const credit = await prisma.credit.findUnique({ where: { id: creditId } })
    if (!credit) return res.status(404).json({ error: 'Crédito no encontrado' })

    const newAmountPaid = Number(credit.amountPaid) + payAmount
    const newBalance = Math.max(0, Number(credit.totalAmount) - newAmountPaid)
    const newStatus = newBalance === 0 ? 'PAID' : 'PARTIAL'

    const updated = await prisma.$transaction(async (tx) => {
      await tx.creditPayment.create({
        data: {
          creditId,
          amount: payAmount,
          paymentMethod: paymentMethod || 'CASH'
        }
      })

      return tx.credit.update({
        where: { id: creditId },
        data: {
          amountPaid: newAmountPaid,
          balance: newBalance,
          status: newStatus
        }
      })
    })

    res.json(updated)
  } catch (error) {
    res.status(400).json({ error: 'Error al registrar el abono' })
  }
})

// ==========================================
// 6. PROVEEDORES & CATÁLOGOS BASE
// ==========================================

app.get('/api/suppliers', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const companyFilter = auth?.companyId ? { companyId: auth.companyId } : {}
    const suppliers = await prisma.supplier.findMany({
      where: companyFilter,
      orderBy: { name: 'asc' }
    })
    res.json(suppliers)
  } catch {
    res.json([])
  }
})

app.post('/api/suppliers', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const { company } = await ensureBaseEntities(auth?.companyId)
    const supplier = await prisma.supplier.create({
      data: {
        name: req.body.name.trim(),
        contact: req.body.contact || null,
        phone: req.body.phone || null,
        nrc: req.body.nrc || null,
        email: req.body.email || null,
        companyId: company.id
      }
    })
    res.status(201).json(supplier)
  } catch {
    res.status(400).json({ error: 'Error al registrar proveedor' })
  }
})

app.get('/api/categories', async (req, res) => {
  try {
    const auth = getAuthContext(req)
    const companyFilter = auth?.companyId ? { companyId: auth.companyId } : {}
    const categories = await prisma.category.findMany({ where: companyFilter })
    res.json(categories)
  } catch {
    res.json([])
  }
})

app.get('/api/inventory', async (req, res) => {
  try {
    const branchId = Number(req.query.branchId) || 1
    const inventory = await prisma.inventory.findMany({
      where: { branchId },
      include: { product: true }
    })
    res.json(inventory)
  } catch {
    res.json([])
  }
})

app.listen(PORT, () => {
  console.log(`Servidor activo en http://localhost:${PORT}`)
})