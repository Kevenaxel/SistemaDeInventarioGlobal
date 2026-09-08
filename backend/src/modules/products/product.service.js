import prisma from '../../config/prisma.js'

export const getProducts = async (companyId, search) => {
  const where = {
    companyId,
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
    include: { category: true, inventories: true },
    orderBy: { id: 'desc' }
  })

  return products.map(p => ({
    ...p,
    stock: p.inventories.reduce((acc, inv) => acc + inv.quantity, 0)
  }))
}

export const createProduct = async (companyId, data) => {
  let category = await prisma.category.findFirst({ where: { companyId } })
  if (!category) {
    category = await prisma.category.create({ data: { name: 'General', companyId } })
  }

  let branch = await prisma.branch.findFirst({ where: { companyId } })
  if (!branch) {
    branch = await prisma.branch.create({ data: { name: 'Sucursal Central', companyId } })
  }

  const cleanBarcode = data.barcode && data.barcode.trim() !== '' ? data.barcode.trim() : null

  const product = await prisma.product.create({
    data: {
      code: data.code.trim(),
      barcode: cleanBarcode,
      name: data.name.trim(),
      purchasePrice: Number(data.purchasePrice || 0),
      salePrice: Number(data.salePrice || 0),
      wholesalePrice: data.wholesalePrice ? Number(data.wholesalePrice) : null,
      minStock: Number(data.minStock || 5),
      hasIva: Boolean(data.hasIva),
      categoryId: category.id,
      companyId
    }
  })

  const initialQty = Number(data.stock || 0)
  await prisma.inventory.create({
    data: {
      productId: product.id,
      branchId: branch.id,
      quantity: initialQty
    }
  })

  return { ...product, stock: initialQty }
}