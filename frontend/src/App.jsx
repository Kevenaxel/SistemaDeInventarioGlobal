import React, { useState, useMemo, useEffect } from 'react'

const IVA_RATE = 0.13
const formatCurrency = (val) => `$${Number(val || 0).toFixed(2)}`
const formatDate = (date) => (date ? new Date(date).toLocaleDateString('es-SV', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
}) : '—')

export default function App() {
  const [currentModule, setCurrentModule] = useState('pos')
  const [userRole, setUserRole] = useState('ADMIN')
  const [activeUser, setActiveUser] = useState('Héctor')

  const [sales, setSales] = useState([])
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [suppliers, setSuppliers] = useState([
    { id: 1, name: 'Distribuidora Global S.A. de C.V.', contact: 'Ing. Roberto Silva', phone: '2660-1122', nrc: '45910-1', email: 'ventas@distglobal.sv' },
    { id: 2, name: 'Importaciones del Pacífico', contact: 'Marta Solís', phone: '2661-8890', nrc: '12880-9', email: 'contacto@impacifico.com' }
  ])

  // Caja y Control
  const [cashOpening, setCashOpening] = useState(50.00)
  const [countedCash, setCountedCash] = useState('')
  const [cashExpenses, setCashExpenses] = useState([
    { id: 1, description: 'Pago de flete local', amount: 6.50, time: '09:15 AM' }
  ])

  const loadData = async () => {
    try {
      const [sRes, pRes, cRes] = await Promise.all([
        fetch('http://localhost:3000/api/sales', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('pos_token')}` }
        }).then(r => r.json()).catch(() => []),
        fetch('http://localhost:3000/api/products', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('pos_token')}` }
        }).then(r => r.json()).catch(() => []),
        fetch('http://localhost:3000/api/customers', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('pos_token')}` }
        }).then(r => r.json()).catch(() => [])
      ])
      if (Array.isArray(sRes)) setSales(sRes)
      if (Array.isArray(pRes)) setProducts(pRes)
      if (Array.isArray(cRes)) setCustomers(cRes)
    } catch (err) {
      console.error('Error al conectar con la API', err)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const accountingStats = useMemo(() => {
    const totalSales = sales.reduce((acc, s) => acc + Number(s.total || 0), 0)
    const cashSales = sales.filter(s => s.paymentMethod === 'CASH').reduce((acc, s) => acc + Number(s.total || 0), 0)
    const creditSales = sales.filter(s => s.paymentMethod === 'CREDIT').reduce((acc, s) => acc + Number(s.total || 0), 0)
    const cardSales = sales.filter(s => s.paymentMethod === 'CARD' || s.paymentMethod === 'TRANSFER').reduce((acc, s) => acc + Number(s.total || 0), 0)
    const totalExpenses = cashExpenses.reduce((acc, e) => acc + Number(e.amount || 0), 0)
    const expectedCashInDrawer = cashOpening + cashSales - totalExpenses
    return { totalSales, cashSales, creditSales, cardSales, totalExpenses, expectedCashInDrawer }
  }, [sales, cashOpening, cashExpenses])

  return (
    <div className="flex h-screen bg-zinc-100 text-zinc-800 antialiased font-sans text-xs overflow-hidden">
      
      {/* SIDEBAR TÉCNICO EMPRESARIAL */}
      <aside className="w-56 bg-zinc-900 text-zinc-300 flex flex-col justify-between border-r border-zinc-800 shrink-0 select-none">
        <div>
          {/* Header Sucursal / Estación */}
          <div className="px-4 py-3.5 border-b border-zinc-800 bg-black/40 flex items-center justify-between">
            <div>
              <div className="text-[11px] tracking-wider uppercase font-bold text-zinc-400">Terminal POS</div>
              <div className="font-semibold text-white text-xs">Sucursal Central 01</div>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" title="En línea" />
          </div>

          {/* Navegación con Iconografía SVG */}
          <nav className="p-2 space-y-0.5">
            <div className="px-2 pt-2 pb-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Caja & Mostrador</div>
            
            <button
              onClick={() => setCurrentModule('pos')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium text-xs transition cursor-pointer ${
                currentModule === 'pos'
                  ? 'bg-zinc-800 text-white font-semibold border-l-2 border-blue-500'
                  : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
              }`}
            >
              <svg className="w-4 h-4 shrink-0 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              <span>Venta & Facturación</span>
            </button>

            <button
              onClick={() => setCurrentModule('products')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium text-xs transition cursor-pointer ${
                currentModule === 'products'
                  ? 'bg-zinc-800 text-white font-semibold border-l-2 border-blue-500'
                  : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
              }`}
            >
              <svg className="w-4 h-4 shrink-0 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
              <span>Catálogo & Stock</span>
            </button>

            <button
              onClick={() => setCurrentModule('suppliers')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium text-xs transition cursor-pointer ${
                currentModule === 'suppliers'
                  ? 'bg-zinc-800 text-white font-semibold border-l-2 border-blue-500'
                  : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
              }`}
            >
              <svg className="w-4 h-4 shrink-0 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
              <span>Proveedores</span>
            </button>

            <button
              onClick={() => setCurrentModule('credits')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium text-xs transition cursor-pointer ${
                currentModule === 'credits'
                  ? 'bg-zinc-800 text-white font-semibold border-l-2 border-blue-500'
                  : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
              }`}
            >
              <svg className="w-4 h-4 shrink-0 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              <span>Cuentas por Cobrar</span>
            </button>

            <div className="px-2 pt-3 pb-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Cierre & Control</div>

            <button
              onClick={() => setCurrentModule('cashClosing')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium text-xs transition cursor-pointer ${
                currentModule === 'cashClosing'
                  ? 'bg-zinc-800 text-white font-semibold border-l-2 border-blue-500'
                  : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
              }`}
            >
              <svg className="w-4 h-4 shrink-0 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span>Arqueo de Turno</span>
            </button>

            {userRole === 'ADMIN' && (
              <button
                onClick={() => setCurrentModule('reports')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium text-xs transition cursor-pointer ${
                  currentModule === 'reports'
                    ? 'bg-zinc-800 text-white font-semibold border-l-2 border-blue-500'
                    : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
                }`}
              >
                <svg className="w-4 h-4 shrink-0 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                <span>Reportes Fiscales</span>
              </button>
            )}
          </nav>
        </div>

        {/* Sesión de Usuario */}
        <div className="p-3 border-t border-zinc-800 bg-black/20">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-zinc-300 font-medium truncate">{activeUser}</span>
            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
              {userRole}
            </span>
          </div>
          <select
            value={userRole}
            onChange={(e) => setUserRole(e.target.value)}
            className="w-full bg-zinc-800 border border-zinc-700 text-zinc-300 rounded px-2 py-1 text-[11px] focus:outline-none cursor-pointer"
          >
            <option value="ADMIN">Perfil: Administrador</option>
            <option value="CASHIER">Perfil: Cajero</option>
          </select>
        </div>
      </aside>

      {/* ÁREA DE TRABAJO */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* BARRA SUPERIOR DE ESTADO FISCAL Y CAJA */}
        <header className="h-10 bg-white border-b border-zinc-200 px-4 flex items-center justify-between select-none shrink-0">
          <div className="flex items-center gap-4 text-[11px] text-zinc-600 font-mono">
            <div>APERTURA: <span className="font-semibold text-zinc-800">{formatCurrency(cashOpening)}</span></div>
            <div className="text-zinc-300">|</div>
            <div>VENTAS EFECTIVO: <span className="font-semibold text-emerald-700">+{formatCurrency(accountingStats.cashSales)}</span></div>
            <div className="text-zinc-300">|</div>
            <div>GASTOS: <span className="font-semibold text-rose-700">-{formatCurrency(accountingStats.totalExpenses)}</span></div>
            <div className="text-zinc-300">|</div>
            <div>ESPERADO EN GAVETA: <span className="font-bold text-zinc-900 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-300">{formatCurrency(accountingStats.expectedCashInDrawer)}</span></div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="px-2 py-1 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-medium text-[11px] border border-zinc-300 transition cursor-pointer"
              title="Recargar datos del servidor"
            >
              Sincronizar
            </button>
          </div>
        </header>

        {/* VISTAS */}
        <div className="flex-1 overflow-hidden p-3">
          {currentModule === 'pos' && (
            <POSModule
              sales={sales}
              setSales={setSales}
              products={products}
              customers={customers}
              setCustomers={setCustomers}
              loadData={loadData}
              activeUser={activeUser}
            />
          )}
          {currentModule === 'products' && (
            <ProductsModule
              products={products}
              setProducts={setProducts}
            />
          )}
          {currentModule === 'suppliers' && (
            <SuppliersModule
              suppliers={suppliers}
              setSuppliers={setSuppliers}
            />
          )}
          {currentModule === 'credits' && (
            <CreditsModule
              sales={sales}
              setSales={setSales}
            />
          )}
          {currentModule === 'cashClosing' && (
            <CashClosingModule
              stats={accountingStats}
              cashOpening={cashOpening}
              setCashOpening={setCashOpening}
              countedCash={countedCash}
              setCountedCash={setCountedCash}
              cashExpenses={cashExpenses}
              setCashExpenses={setCashExpenses}
            />
          )}
          {currentModule === 'reports' && userRole === 'ADMIN' && (
            <ReportsModule
              sales={sales}
              products={products}
            />
          )}
        </div>
      </main>
    </div>
  )
}

// 1. MÓDULO PUNTO DE VENTA (ESTILO REGISTRADORA COMERCIAL)
function POSModule({ sales, setSales, products, customers, setCustomers, loadData, activeUser }) {
  const [cart, setCart] = useState([])
  const [search, setSearch] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('CASH')
  const [amountPaid, setAmountPaid] = useState('')
  const [discount, setDiscount] = useState('')

  const [showFastCustomer, setShowFastCustomer] = useState(false)
  const [customerForm, setCustomerForm] = useState({ name: '', phone: '', email: '' })

  const addToCart = (prod) => {
    const stock = prod.stock ?? 0
    const exists = cart.find(i => i.id === prod.id)
    if (exists) {
      if (exists.quantity >= stock && stock > 0) return alert(`Límite de stock: ${stock} unidades`)
      setCart(cart.map(i => i.id === prod.id ? { ...i, quantity: i.quantity + 1 } : i))
    } else {
      setCart([...cart, {
        id: prod.id,
        code: prod.code,
        name: prod.name,
        price: Number(prod.salePrice),
        purchasePrice: Number(prod.purchasePrice || 0),
        stock,
        quantity: 1
      }])
    }
    setSearch('')
  }

  const subtotal = cart.reduce((acc, it) => acc + (it.price * it.quantity), 0)
  const total = Math.max(0, subtotal - Number(discount || 0))
  const change = Number(amountPaid || 0) > 0 ? Math.max(0, Number(amountPaid) - total) : 0

  // Función infalible de impresión directa con iframe oculto y token JWT validado
  const printTicket = async (saleId) => {
    const numericSaleId = Number(saleId)
    if (!numericSaleId || isNaN(numericSaleId)) {
      console.error('printTicket recibió un ID inválido:', saleId)
      alert('Error: ID de venta inválido para imprimir.')
      return
    }

    try {
      const token = localStorage.getItem('pos_token')
      const response = await fetch(`http://localhost:3000/api/sales/${numericSaleId}/pdf`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      if (!response.ok) throw new Error(`Error al obtener el ticket (Status: ${response.status})`)
      
      const html = await response.text()

      const iframe = document.createElement('iframe')
      iframe.style.position = 'fixed'
      iframe.style.right = '0'
      iframe.style.bottom = '0'
      iframe.style.width = '0'
      iframe.style.height = '0'
      iframe.style.border = '0'
      document.body.appendChild(iframe)

      iframe.contentDocument.open()
      iframe.contentDocument.write(html)
      iframe.contentDocument.close()

      setTimeout(() => {
        iframe.contentWindow.focus()
        iframe.contentWindow.print()
        setTimeout(() => {
          document.body.removeChild(iframe)
        }, 1000)
      }, 500)

    } catch (err) {
      console.error('No se pudo imprimir el comprobante', err)
      alert('No se pudo imprimir el comprobante')
    }
  }

  const handleCreateCustomer = async (e) => {
    e.preventDefault()
    if (!customerForm.name) return
    try {
      const res = await fetch('http://localhost:3000/api/customers', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('pos_token')}`
        },
        body: JSON.stringify(customerForm)
      })
      const created = await res.json()
      if (created?.id) {
        setCustomers(prev => [...prev, created])
        setCustomerId(created.id)
        setShowFastCustomer(false)
        setCustomerForm({ name: '', phone: '', email: '' })
      }
    } catch {
      alert('Error registrando cliente')
    }
  }

  const handleCompleteSale = async (e) => {
    e.preventDefault()
    if (cart.length === 0) return alert('No hay artículos agregados al ticket')
    if (paymentMethod === 'CREDIT' && !customerId) return alert('Selecciona un cliente para ventas al crédito')

    const payload = {
      customerId: customerId ? Number(customerId) : null,
      branchId: 1,
      paymentMethod,
      discount: Number(discount || 0),
      amountPaid: paymentMethod === 'CREDIT' ? 0 : Number(amountPaid || total),
      notes: `Cajero: ${activeUser}`,
      items: cart.map(it => ({ productId: it.id, quantity: it.quantity, unitPrice: it.price }))
    }

    try {
      const token = localStorage.getItem('pos_token')
      const res = await fetch('http://localhost:3000/api/sales', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        const saved = await res.json()
        setCart([])
        setAmountPaid('')
        setDiscount('')

        // Sincronización robusta consultando directamente la API para obtener el ID real de la base de datos
        const updatedSalesRes = await fetch('http://localhost:3000/api/sales', {
          headers: { 'Authorization': `Bearer ${token}` }
        }).then(r => r.json()).catch(() => [])

        if (Array.isArray(updatedSalesRes) && updatedSalesRes.length > 0) {
          setSales(updatedSalesRes)
          
          // Extracción infalible buscando el ID numérico en la respuesta o en el primer elemento de la lista actualizada
          const saleId = Number(saved?.id || saved?.sale?.id || updatedSalesRes[0].id)

          if (saleId && !isNaN(saleId)) {
            printTicket(saleId)
          } else {
            alert('Venta registrada, pero no se pudo determinar el ID para la impresión.')
          }
        } else {
          alert('Venta registrada, pero falló la sincronización del comprobante.')
        }
      } else {
        const errData = await res.json()
        alert(errData.error || 'Error al procesar la venta')
      }
    } catch (err) {
      console.error('Error de red:', err)
      alert('Error de conexión al procesar venta')
    }
  }

  const catalogFiltered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return products.slice(0, 10)
    return products.filter(p => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.barcode?.includes(q)).slice(0, 10)
  }, [products, search])

  return (
    <div className="grid grid-cols-12 gap-3 h-full overflow-hidden">
      
      {/* PANEL IZQUIERDO: BÚSQUEDA Y CUADRÍCULA DE ARTÍCULOS */}
      <div className="col-span-7 flex flex-col h-full gap-2.5">
        
        {/* Barra de escaneo / búsqueda */}
        <div className="bg-white border border-zinc-300 rounded p-2.5 shadow-2xs flex items-center gap-2">
          <span className="font-mono text-[10px] text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200">F2</span>
          <input
            type="text"
            placeholder="Escanear código de barra o buscar producto..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-transparent text-xs outline-none text-zinc-800 placeholder-zinc-400 font-medium"
            autoFocus
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-zinc-400 hover:text-zinc-600 font-bold px-1.5 cursor-pointer">✕</button>
          )}
        </div>

        {/* Catálogo en Cuadrícula Comercial */}
        <div className="bg-white border border-zinc-300 rounded shadow-2xs flex-1 p-2 overflow-y-auto">
          <div className="grid grid-cols-3 gap-2">
            {catalogFiltered.map(p => (
              <div
                key={p.id}
                onClick={() => addToCart(p)}
                className="border border-zinc-200 hover:border-blue-500 rounded p-2 bg-zinc-50/50 hover:bg-white cursor-pointer transition select-none flex flex-col justify-between h-20 active:scale-[0.98]"
              >
                <div>
                  <div className="font-bold text-zinc-800 truncate text-[11px] leading-tight">{p.name}</div>
                  <div className="font-mono text-[10px] text-zinc-400 truncate">{p.code}</div>
                </div>
                <div className="flex justify-between items-end border-t border-zinc-100 pt-1">
                  <span className="text-[10px] font-mono text-zinc-500">{p.stock ?? 0} disp.</span>
                  <span className="font-mono font-bold text-zinc-900 text-xs">{formatCurrency(p.salePrice)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* PANEL DERECHO: RECIBO DE COBRO (TICKET DE CAJA) */}
      <div className="col-span-5 bg-white border border-zinc-300 rounded shadow-2xs flex flex-col h-full overflow-hidden">
        
        {/* Cabecera del Ticket */}
        <div className="px-3 py-2 bg-zinc-50 border-b border-zinc-200 flex justify-between items-center select-none">
          <div className="font-semibold text-zinc-700 text-xs">Registro de Venta</div>
          <div className="font-mono text-[11px] text-zinc-500">{cart.length} ítems</div>
        </div>

        {/* Detalle del Ticket */}
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100">
          {cart.length === 0 ? (
            <div className="h-full flex items-center justify-center text-zinc-400 text-xs select-none">
              Sin artículos cargados
            </div>
          ) : (
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-zinc-50 text-[10px] text-zinc-500 uppercase border-b border-zinc-200">
                <tr>
                  <th className="p-2">Descripción</th>
                  <th className="p-2 w-12 text-center">Cant</th>
                  <th className="p-2 w-16 text-right">P. Unit</th>
                  <th className="p-2 w-16 text-right">Total</th>
                  <th className="p-2 w-6"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {cart.map(item => (
                  <tr key={item.id} className="hover:bg-zinc-50">
                    <td className="p-2 font-sans font-medium text-zinc-800 text-[11px] truncate max-w-[120px]">{item.name}</td>
                    <td className="p-2 text-center">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={e => setCart(cart.map(it => it.id === item.id ? { ...it, quantity: Math.max(1, Number(e.target.value)) } : it))}
                        className="w-10 text-center border border-zinc-300 rounded py-0.5 text-xs font-bold"
                      />
                    </td>
                    <td className="p-2 text-right text-zinc-600">{formatCurrency(item.price)}</td>
                    <td className="p-2 text-right font-bold text-zinc-900">{formatCurrency(item.price * item.quantity)}</td>
                    <td className="p-2 text-center">
                      <button onClick={() => setCart(cart.filter(it => it.id !== item.id))} className="text-zinc-400 hover:text-rose-600 font-bold cursor-pointer">×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Panel de Cobro & Formas de Pago */}
        <form onSubmit={handleCompleteSale} className="border-t border-zinc-200 bg-zinc-50/70 p-3 space-y-2 select-none">
          
          {/* Selector Cliente */}
          <div className="flex gap-1">
            <select
              value={customerId}
              onChange={e => setCustomerId(e.target.value)}
              className="flex-1 bg-white border border-zinc-300 rounded px-2 py-1 text-xs text-zinc-800 focus:outline-none cursor-pointer"
            >
              <option value="">Consumidor Final</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button
              type="button"
              onClick={() => setShowFastCustomer(true)}
              className="px-2.5 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-700 font-bold rounded border border-zinc-300 cursor-pointer"
              title="Registrar nuevo cliente"
            >
              +
            </button>
          </div>

          {/* Selector Forma de Pago */}
          <div className="grid grid-cols-4 gap-1 font-medium text-[11px]">
            {['CASH', 'CARD', 'TRANSFER', 'CREDIT'].map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPaymentMethod(method)}
                className={`py-1 rounded border text-center transition cursor-pointer ${
                  paymentMethod === method
                    ? 'bg-zinc-800 text-white border-zinc-900 font-semibold'
                    : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                }`}
              >
                {method === 'CASH' && 'Efectivo'}
                {method === 'CARD' && 'Tarjeta'}
                {method === 'TRANSFER' && 'Transf.'}
                {method === 'CREDIT' && 'Crédito'}
              </button>
            ))}
          </div>

          {/* Importe recibido y cambio (si es efectivo) */}
          {paymentMethod === 'CASH' && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">Recibido ($)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amountPaid}
                  onChange={e => setAmountPaid(e.target.value)}
                  className="w-full bg-white border border-zinc-300 rounded px-2 py-1 font-mono font-bold text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">Cambio</label>
                <div className="bg-white border border-zinc-300 rounded px-2 py-1 font-mono font-bold text-xs text-emerald-700">
                  {formatCurrency(change)}
                </div>
              </div>
            </div>
          )}

          {/* Desglose Totales */}
          <div className="border-t border-zinc-200 pt-2 space-y-1 font-mono text-xs">
            <div className="flex justify-between text-zinc-600 text-[11px]">
              <span>SUBTOTAL:</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between items-center text-zinc-900 font-black text-sm pt-1 border-t border-zinc-200">
              <span>TOTAL A COBRAR:</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold rounded text-xs tracking-wide transition shadow-sm cursor-pointer"
          >
            Cobrar e Imprimir Comprobante [F10]
          </button>
        </form>
      </div>

      {/* MODAL RÁPIDO: CLIENTE */}
      {showFastCustomer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded border border-zinc-300 w-full max-w-xs p-4 shadow-xl space-y-3">
            <div className="font-semibold text-xs text-zinc-800 border-b border-zinc-200 pb-1.5">Nuevo Cliente</div>
            <form onSubmit={handleCreateCustomer} className="space-y-2">
              <input
                type="text"
                required
                placeholder="Nombre completo *"
                value={customerForm.name}
                onChange={e => setCustomerForm({ ...customerForm, name: e.target.value })}
                className="w-full p-1.5 border border-zinc-300 rounded text-xs"
              />
              <input
                type="text"
                placeholder="Teléfono"
                value={customerForm.phone}
                onChange={e => setCustomerForm({ ...customerForm, phone: e.target.value })}
                className="w-full p-1.5 border border-zinc-300 rounded text-xs"
              />
              <div className="flex justify-end gap-1.5 pt-2 border-t border-zinc-100">
                <button type="button" onClick={() => setShowFastCustomer(false)} className="px-2.5 py-1 text-xs text-zinc-600 hover:bg-zinc-100 rounded cursor-pointer">Cancelar</button>
                <button type="submit" className="px-3 py-1 bg-zinc-900 text-white rounded text-xs font-semibold cursor-pointer">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// 2. MÓDULO CATÁLOGO Y PRODUCTOS (ALTA DENSIDAD)
function ProductsModule({ products, setProducts }) {
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({
    code: '', barcode: '', name: '', purchasePrice: '', salePrice: '', wholesalePrice: '', stock: '10', minStock: '5', hasIva: true
  })

  const handleSaveProduct = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch('http://localhost:3000/api/products', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('pos_token')}`
        },
        body: JSON.stringify(form)
      })
      if (!res.ok) throw new Error('Error al registrar')
      const created = await res.json()
      setProducts(prev => [created, ...prev])
      setShowAdd(false)
      setForm({ code: '', barcode: '', name: '', purchasePrice: '', salePrice: '', wholesalePrice: '', stock: '10', minStock: '5', hasIva: true })
    } catch {
      alert('Error al guardar el producto en el servidor')
    }
  }

  return (
    <div className="space-y-3 h-full flex flex-col">
      <div className="flex justify-between items-center bg-white p-2.5 border border-zinc-300 rounded select-none">
        <div>
          <h2 className="font-bold text-zinc-900 text-xs uppercase tracking-wide">Catálogo de Productos & Existencias</h2>
          <p className="text-[11px] text-zinc-500">Mantenimiento de precios, costos e inventario</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="bg-zinc-900 hover:bg-zinc-800 text-white font-medium px-3 py-1.5 rounded text-xs transition cursor-pointer"
        >
          + Agregar Producto
        </button>
      </div>

      <div className="bg-white border border-zinc-300 rounded overflow-hidden flex-1 flex flex-col">
        <div className="overflow-y-auto flex-1">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead className="bg-zinc-100 text-zinc-600 font-semibold border-b border-zinc-300 uppercase text-[10px] select-none sticky top-0">
              <tr>
                <th className="p-2.5">Código</th>
                <th className="p-2.5 font-sans">Descripción</th>
                <th className="p-2.5 text-right">P. Compra</th>
                <th className="p-2.5 text-right">P. Venta</th>
                <th className="p-2.5 text-right">Mayoreo</th>
                <th className="p-2.5 text-center">Stock</th>
                <th className="p-2.5 text-center">Impuesto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {products.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-zinc-400 font-sans">
                    No hay productos en inventario. Presione "+ Agregar Producto" para registrar.
                  </td>
                </tr>
              ) : (
                products.map(p => (
                  <tr key={p.id} className="hover:bg-zinc-50/80">
                    <td className="p-2.5 font-bold text-zinc-800">{p.code}</td>
                    <td className="p-2.5 font-sans font-medium text-zinc-900">{p.name}</td>
                    <td className="p-2.5 text-right text-zinc-600">{formatCurrency(p.purchasePrice)}</td>
                    <td className="p-2.5 text-right font-bold text-zinc-900">{formatCurrency(p.salePrice)}</td>
                    <td className="p-2.5 text-right text-zinc-500">{formatCurrency(p.wholesalePrice || p.salePrice)}</td>
                    <td className="p-2.5 text-center font-bold text-zinc-800">{p.stock ?? 0}</td>
                    <td className="p-2.5 text-center">
                      <span className="font-sans text-[10px] px-1.5 py-0.5 rounded border border-zinc-300 bg-zinc-100 text-zinc-600">
                        {p.hasIva ? 'IVA 13%' : 'Exento'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded border border-zinc-300 w-full max-w-md p-4 shadow-xl space-y-3 text-xs">
            <div className="font-semibold text-zinc-900 border-b border-zinc-200 pb-2">Registrar Nuevo Artículo</div>
            <form onSubmit={handleSaveProduct} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">Código *</label>
                  <input
                    type="text"
                    required
                    placeholder="PRD-001"
                    value={form.code}
                    onChange={e => setForm({ ...form, code: e.target.value })}
                    className="w-full p-1.5 border border-zinc-300 rounded font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">Código de Barra</label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={form.barcode}
                    onChange={e => setForm({ ...form, barcode: e.target.value })}
                    className="w-full p-1.5 border border-zinc-300 rounded font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">Nombre / Descripción *</label>
                <input
                  type="text"
                  required
                  placeholder="Nombre comercial del producto"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className="w-full p-1.5 border border-zinc-300 rounded"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">P. Compra *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={form.purchasePrice}
                    onChange={e => setForm({ ...form, purchasePrice: e.target.value })}
                    className="w-full p-1.5 border border-zinc-300 rounded font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">P. Venta *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={form.salePrice}
                    onChange={e => setForm({ ...form, salePrice: e.target.value })}
                    className="w-full p-1.5 border border-zinc-300 rounded font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">Mayoreo</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={form.wholesalePrice}
                    onChange={e => setForm({ ...form, wholesalePrice: e.target.value })}
                    className="w-full p-1.5 border border-zinc-300 rounded font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">Stock Inicial</label>
                  <input
                    type="number"
                    value={form.stock}
                    onChange={e => setForm({ ...form, stock: e.target.value })}
                    className="w-full p-1.5 border border-zinc-300 rounded font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase font-semibold block mb-0.5">Stock Mínimo</label>
                  <input
                    type="number"
                    value={form.minStock}
                    onChange={e => setForm({ ...form, minStock: e.target.value })}
                    className="w-full p-1.5 border border-zinc-300 rounded font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-200">
                <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-1.5 text-zinc-600 hover:bg-zinc-100 rounded cursor-pointer">Cancelar</button>
                <button type="submit" className="px-4 py-1.5 bg-zinc-900 text-white rounded font-semibold cursor-pointer">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// 3. MÓDULO PROVEEDORES
function SuppliersModule({ suppliers, setSuppliers }) {
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', contact: '', phone: '', nrc: '', email: '' })

  const handleSaveSupplier = (e) => {
    e.preventDefault()
    setSuppliers([...suppliers, { id: Date.now(), ...form }])
    setShowAdd(false)
    setForm({ name: '', contact: '', phone: '', nrc: '', email: '' })
  }

  return (
    <div className="space-y-3 h-full flex flex-col">
      <div className="flex justify-between items-center bg-white p-2.5 border border-zinc-300 rounded select-none">
        <div>
          <h2 className="font-bold text-zinc-900 text-xs uppercase tracking-wide">Directorio de Proveedores</h2>
          <p className="text-[11px] text-zinc-500">Contactos comerciales y créditos fiscales</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="bg-zinc-900 hover:bg-zinc-800 text-white font-medium px-3 py-1.5 rounded text-xs transition cursor-pointer">
          + Nuevo Proveedor
        </button>
      </div>

      <div className="bg-white border border-zinc-300 rounded overflow-hidden flex-1">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-100 text-zinc-600 font-semibold border-b border-zinc-300 uppercase text-[10px] select-none">
            <tr>
              <th className="p-2.5">Razón Social</th>
              <th className="p-2.5">Contacto</th>
              <th className="p-2.5">Teléfono</th>
              <th className="p-2.5">NRC</th>
              <th className="p-2.5">Correo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 font-sans">
            {suppliers.map(s => (
              <tr key={s.id} className="hover:bg-zinc-50">
                <td className="p-2.5 font-bold text-zinc-900">{s.name}</td>
                <td className="p-2.5 text-zinc-700">{s.contact || '—'}</td>
                <td className="p-2.5 font-mono">{s.phone}</td>
                <td className="p-2.5 font-mono text-zinc-500">{s.nrc || '—'}</td>
                <td className="p-2.5 text-zinc-600">{s.email || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded border border-zinc-300 w-full max-w-sm p-4 shadow-xl space-y-2 text-xs">
            <div className="font-semibold text-zinc-900 border-b border-zinc-200 pb-1.5">Nuevo Proveedor</div>
            <form onSubmit={handleSaveSupplier} className="space-y-2">
              <input type="text" required placeholder="Razón Social *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full p-1.5 border border-zinc-300 rounded" />
              <input type="text" placeholder="Persona de contacto" value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} className="w-full p-1.5 border border-zinc-300 rounded" />
              <input type="text" required placeholder="Teléfono *" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full p-1.5 border border-zinc-300 rounded font-mono" />
              <input type="text" placeholder="NRC (Registro fiscal)" value={form.nrc} onChange={e => setForm({ ...form, nrc: e.target.value })} className="w-full p-1.5 border border-zinc-300 rounded font-mono" />
              <input type="email" placeholder="Correo electrónico" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full p-1.5 border border-zinc-300 rounded" />
              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-200">
                <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-1 text-zinc-600 cursor-pointer">Cancelar</button>
                <button type="submit" className="px-3 py-1 bg-zinc-900 text-white rounded font-semibold cursor-pointer">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// 4. MÓDULO CUENTAS POR COBRAR (CRÉDITOS COMERCIALES)
function CreditsModule({ sales, setSales }) {
  const creditSales = sales.filter(s => s.paymentMethod === 'CREDIT')
  const totalReceivable = creditSales.reduce((sum, s) => sum + Number(s.total || 0), 0)

  const handlePayCredit = (id) => {
    if (confirm('¿Registrar cancelación total de esta cuenta por cobrar?')) {
      setSales(sales.map(s => s.id === id ? { ...s, paymentMethod: 'CASH', notes: 'Liquidado en ventanilla' } : s))
    }
  }

  return (
    <div className="space-y-3 h-full flex flex-col">
      <div className="flex justify-between items-center bg-white p-2.5 border border-zinc-300 rounded select-none">
        <div>
          <h2 className="font-bold text-zinc-900 text-xs uppercase tracking-wide">Cartera de Créditos (Cuentas por Cobrar)</h2>
          <p className="text-[11px] text-zinc-500">Gestión de cobro a clientes con saldo pendiente</p>
        </div>
        <div className="font-mono text-right bg-zinc-50 border border-zinc-300 px-3 py-1 rounded">
          <span className="text-[10px] text-zinc-500 block uppercase font-sans">Saldo Total Pendiente:</span>
          <span className="font-bold text-sm text-zinc-900">{formatCurrency(totalReceivable)}</span>
        </div>
      </div>

      <div className="bg-white border border-zinc-300 rounded overflow-hidden flex-1">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-100 text-zinc-600 font-semibold border-b border-zinc-300 uppercase text-[10px] select-none">
            <tr>
              <th className="p-2.5 font-mono">N° Factura</th>
              <th className="p-2.5">Cliente</th>
              <th className="p-2.5">Emisión</th>
              <th className="p-2.5 text-right font-mono">Monto Deuda</th>
              <th className="p-2.5 text-center">Estado</th>
              <th className="p-2.5 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 font-sans">
            {creditSales.length === 0 ? (
              <tr><td colSpan="6" className="p-8 text-center text-zinc-400">Sin cuentas pendientes de cobro</td></tr>
            ) : (
              creditSales.map(s => (
                <tr key={s.id} className="hover:bg-zinc-50">
                  <td className="p-2.5 font-mono font-bold text-zinc-900">{s.saleNumber}</td>
                  <td className="p-2.5 font-medium">{s.customer?.name || 'Consumidor Final'}</td>
                  <td className="p-2.5 text-zinc-500">{formatDate(s.createdAt)}</td>
                  <td className="p-2.5 text-right font-mono font-bold text-zinc-900">{formatCurrency(s.total)}</td>
                  <td className="p-2.5 text-center">
                    <span className="px-2 py-0.5 text-[10px] rounded border border-amber-300 bg-amber-50 text-amber-800 font-medium">
                      Pendiente
                    </span>
                  </td>
                  <td className="p-2.5 text-right">
                    <button
                      onClick={() => handlePayCredit(s.id)}
                      className="bg-zinc-800 hover:bg-zinc-900 text-white font-medium px-2.5 py-1 rounded text-xs transition cursor-pointer"
                    >
                      Abonar / Cancelar
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// 5. MÓDULO ARQUEO Y CONCILIACIÓN DE CAJA
function CashClosingModule({ stats, cashOpening, setCashOpening, countedCash, setCountedCash, cashExpenses, setCashExpenses }) {
  const [expenseForm, setExpenseForm] = useState({ description: '', amount: '' })
  const diff = countedCash !== '' ? Number(countedCash) - stats.expectedCashInDrawer : null

  const handleAddExpense = (e) => {
    e.preventDefault()
    if (!expenseForm.description || !expenseForm.amount) return
    setCashExpenses([...cashExpenses, { id: Date.now(), description: expenseForm.description, amount: Number(expenseForm.amount), time: new Date().toLocaleTimeString() }])
    setExpenseForm({ description: '', amount: '' })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-3">
      <div className="bg-white border border-zinc-300 rounded p-3 select-none">
        <h2 className="font-bold text-zinc-900 text-xs uppercase tracking-wide">Conciliación y Arqueo de Turno</h2>
        <p className="text-[11px] text-zinc-500">Auditoría física de efectivo contra transacciones del sistema</p>
      </div>

      <div className="grid grid-cols-3 gap-2 font-mono">
        <div className="bg-white border border-zinc-300 rounded p-2.5">
          <span className="text-[10px] text-zinc-500 uppercase block font-sans">Apertura</span>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-zinc-400">$</span>
            <input
              type="number"
              step="0.01"
              value={cashOpening}
              onChange={e => setCashOpening(Number(e.target.value))}
              className="font-bold text-sm text-zinc-900 w-full outline-none"
            />
          </div>
        </div>

        <div className="bg-white border border-zinc-300 rounded p-2.5">
          <span className="text-[10px] text-zinc-500 uppercase block font-sans">Ventas Efectivo</span>
          <p className="font-bold text-sm text-emerald-700 mt-1">+{formatCurrency(stats.cashSales)}</p>
        </div>

        <div className="bg-white border border-zinc-300 rounded p-2.5">
          <span className="text-[10px] text-zinc-500 uppercase block font-sans">Salidas Autorizadas</span>
          <p className="font-bold text-sm text-rose-700 mt-1">-{formatCurrency(stats.totalExpenses)}</p>
        </div>
      </div>

      <div className="bg-white border border-zinc-300 rounded p-3.5 space-y-3 select-none">
        <div className="flex justify-between items-center border-b border-zinc-200 pb-2">
          <div>
            <div className="font-semibold text-zinc-800 text-xs">Conteo Físico de Gaveta</div>
            <div className="text-[11px] text-zinc-500">Ingrese el monto real contado en billetes y monedas</div>
          </div>
          <div className="font-mono text-right">
            <span className="text-[10px] text-zinc-400 uppercase block font-sans">Esperado</span>
            <span className="font-bold text-sm text-zinc-900">{formatCurrency(stats.expectedCashInDrawer)}</span>
          </div>
        </div>

        <input
          type="number"
          step="0.01"
          placeholder="Monto contado ($)"
          value={countedCash}
          onChange={e => setCountedCash(e.target.value)}
          className="w-full p-2 border border-zinc-300 rounded font-mono font-bold text-sm outline-none focus:border-zinc-500"
        />

        {diff !== null && (
          <div className={`p-2 rounded font-mono font-semibold text-xs text-center border ${
            diff === 0 ? 'bg-zinc-100 text-zinc-800 border-zinc-300' :
            diff > 0 ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-rose-50 text-rose-800 border-rose-300'
          }`}>
            {diff === 0 ? 'Caja Cuadrada ($0.00)' : diff > 0 ? `Sobrante: ${formatCurrency(diff)}` : `Faltante: ${formatCurrency(Math.abs(diff))}`}
          </div>
        )}
      </div>

      {/* Salidas de caja */}
      <div className="bg-white border border-zinc-300 rounded p-3 select-none space-y-2">
        <div className="font-semibold text-zinc-800 text-xs">Registrar Salida de Dinero (Gasto Menor)</div>
        <form onSubmit={handleAddExpense} className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Motivo del egreso"
            value={expenseForm.description}
            onChange={e => setExpenseForm({ ...expenseForm, description: e.target.value })}
            className="flex-1 p-1.5 border border-zinc-300 rounded text-xs"
          />
          <input
            type="number"
            step="0.01"
            required
            placeholder="$ Monto"
            value={expenseForm.amount}
            onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })}
            className="w-24 p-1.5 border border-zinc-300 rounded font-mono text-xs font-bold"
          />
          <button type="submit" className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-900 text-white rounded text-xs font-medium cursor-pointer">
            Registrar
          </button>
        </form>

        {cashExpenses.length > 0 && (
          <div className="border border-zinc-200 rounded overflow-hidden mt-2 font-mono text-[11px]">
            <table className="w-full text-left">
              <tbody className="divide-y divide-zinc-200">
                {cashExpenses.map(e => (
                  <tr key={e.id} className="hover:bg-zinc-50">
                    <td className="p-1.5 font-sans text-zinc-700">{e.description}</td>
                    <td className="p-1.5 text-right font-bold text-rose-700">-{formatCurrency(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// 6. MÓDULO REPORTES FISCALES
function ReportsModule({ sales, products }) {
  const totalSales = sales.reduce((sum, s) => sum + Number(s.total || 0), 0)
  const baseRevenue = totalSales / (1 + IVA_RATE)
  const ivaDebit = totalSales - baseRevenue

  const inventoryCostValuation = products.reduce((acc, p) => acc + (Number(p.purchasePrice || 0) * Number(p.stock || 0)), 0)
  const inventorySaleValuation = products.reduce((acc, p) => acc + (Number(p.salePrice || 0) * Number(p.stock || 0)), 0)
  const potentialProfit = inventorySaleValuation - inventoryCostValuation

  return (
    <div className="space-y-3 h-full flex flex-col font-sans">
      <div className="bg-white border border-zinc-300 rounded p-2.5 select-none">
        <h2 className="font-bold text-zinc-900 text-xs uppercase tracking-wide">Auditoría Fiscal & Valuación Contable</h2>
        <p className="text-[11px] text-zinc-500">Cálculo de Débito Fiscal IVA (13%) y valoración de mercadería</p>
      </div>

      <div className="grid grid-cols-4 gap-2 font-mono">
        <div className="bg-white border border-zinc-300 rounded p-2.5">
          <span className="text-[10px] text-zinc-500 uppercase block font-sans">Venta Bruta</span>
          <p className="font-bold text-sm text-zinc-900 mt-0.5">{formatCurrency(totalSales)}</p>
        </div>
        <div className="bg-white border border-zinc-300 rounded p-2.5">
          <span className="text-[10px] text-zinc-500 uppercase block font-sans">Débito Fiscal (IVA 13%)</span>
          <p className="font-bold text-sm text-zinc-900 mt-0.5">{formatCurrency(ivaDebit)}</p>
        </div>
        <div className="bg-white border border-zinc-300 rounded p-2.5">
          <span className="text-[10px] text-zinc-500 uppercase block font-sans">Ingreso Neto Base</span>
          <p className="font-bold text-sm text-zinc-900 mt-0.5">{formatCurrency(baseRevenue)}</p>
        </div>
        <div className="bg-white border border-zinc-300 rounded p-2.5">
          <span className="text-[10px] text-zinc-500 uppercase block font-sans">Valuación Stock (Costo)</span>
          <p className="font-bold text-sm text-zinc-900 mt-0.5">{formatCurrency(inventoryCostValuation)}</p>
          <span className="text-[10px] text-emerald-700 block font-sans mt-0.5">Margen: +{formatCurrency(potentialProfit)}</span>
        </div>
      </div>

      <div className="bg-white border border-zinc-300 rounded overflow-hidden flex-1 flex flex-col">
        <div className="overflow-y-auto flex-1">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead className="bg-zinc-100 text-zinc-600 font-semibold border-b border-zinc-300 uppercase text-[10px] select-none sticky top-0">
              <tr>
                <th className="p-2.5">Comprobante</th>
                <th className="p-2.5">Fecha</th>
                <th className="p-2.5 font-sans">Cliente</th>
                <th className="p-2.5">Método</th>
                <th className="p-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 font-sans">
              {sales.length === 0 ? (
                <tr><td colSpan="5" className="p-6 text-center text-zinc-400">Sin transacciones registradas</td></tr>
              ) : (
                sales.map(s => (
                  <tr key={s.id} className="hover:bg-zinc-50">
                    <td className="p-2.5 font-mono font-bold text-zinc-900">{s.saleNumber}</td>
                    <td className="p-2.5 font-mono text-zinc-500">{formatDate(s.createdAt)}</td>
                    <td className="p-2.5 font-medium">{s.customer?.name || 'Consumidor Final'}</td>
                    <td className="p-2.5 font-mono text-zinc-700">{s.paymentMethod}</td>
                    <td className="p-2.5 text-right font-mono font-bold text-zinc-900">{formatCurrency(s.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}