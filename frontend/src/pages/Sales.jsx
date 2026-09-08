import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import toast from 'react-hot-toast'
import { formatCurrency, formatDateTime } from '../utils/formatCurrency'

const IVA_RATE = 0.13

const paymentLabels = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
  CREDIT: 'Crédito',
  MIXED: 'Mixto'
}

const statusColors = {
  COMPLETED: 'bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-md text-xs font-semibold',
  CANCELLED: 'bg-red-50 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-md text-xs font-semibold',
  REFUNDED: 'bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-md text-xs font-semibold',
  PENDING: 'bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-md text-xs font-semibold'
}

const statusLabels = {
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  REFUNDED: 'Devuelta',
  PENDING: 'Pendiente'
}

const Sales = () => {
  const qc = useQueryClient()

  const [showModal, setShowModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showCustomerModal, setShowCustomerModal] = useState(false)
  const [selectedSale, setSelectedSale] = useState(null)

  const [productSearch, setProductSearch] = useState('')
  const [saleSearch, setSaleSearch] = useState('')
  const [details, setDetails] = useState([])

  const [form, setForm] = useState({
    customerId: '',
    branchId: 1,
    paymentMethod: 'CASH',
    amountPaid: '',
    discount: '',
    notes: ''
  })

  const [customerForm, setCustomerForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: ''
  })

  const { data: sales = [], isLoading: loadingSales } = useQuery({
    queryKey: ['sales'],
    queryFn: () => api.get('/sales').then(r => r.data).catch(() => [])
  })

  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => api.get('/customers').then(r => r.data).catch(() => [])
  })

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.get('/products').then(r => r.data).catch(() => [])
  })

  const { data: inventory = [], refetch: refetchInventory } = useQuery({
    queryKey: ['inventory'],
    queryFn: () => api.get('/inventory?branchId=1').then(r => r.data).catch(() => [])
  })

  // Función infalible por inyección directa de impresión mediante iframe oculto
  const printTicket = async (saleId) => {
    try {
      const token = localStorage.getItem('pos_token')
      const response = await fetch(`http://localhost:3000/api/sales/${saleId}/pdf`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      if (!response.ok) throw new Error('Error al obtener el ticket')
      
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
      toast.error('No se pudo imprimir el comprobante')
    }
  }

  const createSale = useMutation({
    mutationFn: d => api.post('/sales', d),
    onSuccess: (res) => {
      toast.dismiss()
      qc.invalidateQueries(['sales'])
      qc.invalidateQueries(['inventory'])
      qc.invalidateQueries(['dashboard'])
      qc.invalidateQueries(['reports'])
      
      const savedSale = res.data
      toast.success(
        (t) => (
          <div className="flex items-center gap-3">
            <span>Venta registrada correctamente</span>
            {savedSale?.id && (
              <button
                onClick={() => {
                  printTicket(savedSale.id)
                  toast.dismiss(t.id)
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition"
              >
                🖨️ Imprimir Ticket
              </button>
            )}
          </div>
        ),
        { duration: 8000 }
      )
      resetModal()
    },
    onError: (err) => {
      toast.dismiss()
      toast.error(err.response?.data?.error || 'Error al registrar venta')
    }
  })

  const createCustomer = useMutation({
    mutationFn: d => api.post('/customers', d),
    onSuccess: (res) => {
      toast.dismiss()
      qc.invalidateQueries(['customers'])
      toast.success('Cliente creado correctamente')
      const newCustomer = res.data
      if (newCustomer?.id) {
        setForm(prev => ({ ...prev, customerId: newCustomer.id }))
      }
      setShowCustomerModal(false)
      setCustomerForm({ name: '', phone: '', email: '', address: '' })
    },
    onError: (err) => {
      toast.dismiss()
      toast.error(err.response?.data?.error || 'Error al registrar cliente')
    }
  })

  const resetModal = () => {
    setShowModal(false)
    setDetails([])
    setProductSearch('')
    setForm({
      customerId: '',
      branchId: 1,
      paymentMethod: 'CASH',
      amountPaid: '',
      discount: '',
      notes: ''
    })
  }

  const getStock = (productId) => {
    const inv = inventory.find(i => i.productId === productId || i.product?.id === productId)
    return inv?.quantity ?? 15
  }

  const calculateRealCost = (purchasePrice, isDeclarable = true) => {
    const costWithIva = Number(purchasePrice || 0)
    const baseCost = costWithIva / (1 + IVA_RATE)
    return isDeclarable ? baseCost * 0.99 : baseCost
  }

  const calculateCostIva = (purchasePrice) => {
    const costWithIva = Number(purchasePrice || 0)
    const baseCost = costWithIva / (1 + IVA_RATE)
    return costWithIva - baseCost
  }

  const addProduct = (product) => {
    const stock = getStock(product.id)
    if (stock === 0) {
      toast.error(`Sin existencias: ${product.name}`)
      return
    }

    const existing = details.find(d => d.productId === product.id)
    if (existing) {
      if (existing.quantity >= stock) {
        toast.error(`Stock máximo disponible: ${stock}`)
        return
      }
      setDetails(details.map(d =>
        d.productId === product.id ? { ...d, quantity: d.quantity + 1 } : d
      ))
    } else {
      const purchasePrice = Number(product.purchasePrice || 0)
      const salePrice = Number(product.salePrice || 0)
      const isDeclarable = product.isDeclarable ?? true
      const realCost = calculateRealCost(purchasePrice, isDeclarable)
      const costIva = calculateCostIva(purchasePrice)

      setDetails([
        ...details,
        {
          productId: product.id,
          productName: product.name,
          productCode: product.code,
          price: salePrice,
          purchasePrice,
          realCostUnit: realCost,
          costIvaUnit: costIva,
          profitUnit: salePrice - realCost,
          stock,
          quantity: 1
        }
      ])
    }
    setProductSearch('')
  }

  const updateQty = (productId, qty) => {
    const detail = details.find(d => d.productId === productId)
    if (!detail) return
    if (qty > detail.stock) {
      toast.error(`Stock máximo disponible: ${detail.stock}`)
      return
    }
    if (qty < 1) return
    setDetails(details.map(d =>
      d.productId === productId ? { ...d, quantity: qty } : d
    ))
  }

  const removeDetail = (productId) => {
    setDetails(details.filter(d => d.productId !== productId))
  }

  const subtotal = details.reduce((sum, item) => sum + (Number(item.price) * Number(item.quantity)), 0)
  const totalCostIva = details.reduce((sum, item) => sum + (Number(item.costIvaUnit) * Number(item.quantity)), 0)
  const totalRealCost = details.reduce((sum, item) => sum + (Number(item.realCostUnit) * Number(item.quantity)), 0)
  const discountAmount = Number(form.discount || 0)
  const total = Math.max(0, subtotal - discountAmount)
  const estimatedProfit = Math.max(0, (subtotal - totalRealCost) - discountAmount)
  const change = Number(form.amountPaid || 0) > 0 ? Math.max(0, Number(form.amountPaid) - total) : 0

  const handleSubmit = (e) => {
    e.preventDefault()
    toast.dismiss()

    if (details.length === 0) {
      toast.error('Agrega al menos un artículo a la factura')
      return
    }

    if (form.paymentMethod === 'CREDIT' && !form.customerId) {
      toast.error('Selecciona un cliente para ventas al crédito')
      return
    }

    createSale.mutate({
      customerId: form.customerId ? Number(form.customerId) : null,
      branchId: Number(form.branchId) || 1,
      paymentMethod: form.paymentMethod,
      discount: discountAmount,
      amountPaid: form.paymentMethod === 'CREDIT' ? 0 : Number(form.amountPaid || total),
      taxAmount: totalCostIva,
      notes: form.notes,
      items: details.map(d => ({
        productId: d.productId,
        quantity: d.quantity,
        unitPrice: d.price
      }))
    })
  }

  const filteredSales = useMemo(() => {
    const term = saleSearch.toLowerCase().trim()
    if (!term) return sales
    return sales.filter(s =>
      s.saleNumber?.toLowerCase().includes(term) ||
      s.customer?.name?.toLowerCase().includes(term) ||
      s.paymentMethod?.toLowerCase().includes(term) ||
      s.status?.toLowerCase().includes(term)
    )
  }, [sales, saleSearch])

  const filteredProducts = useMemo(() => {
    const term = productSearch.toLowerCase().trim()
    if (!term) return products.slice(0, 6)
    return products.filter(p =>
      p.name?.toLowerCase().includes(term) ||
      p.code?.toLowerCase().includes(term) ||
      p.barcode?.includes(term)
    ).slice(0, 6)
  }, [products, productSearch])

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto p-2 font-sans text-slate-800">
      
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Ventas & Facturación</h1>
          <p className="text-slate-500 text-sm mt-0.5 font-medium">Control de transacciones, caja y desglose fiscal</p>
        </div>
        <button
          onClick={() => {
            refetchInventory()
            setShowModal(true)
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-md shadow-blue-100 transition-all flex items-center gap-2 cursor-pointer"
        >
          <span className="text-lg leading-none">+</span> Nueva venta
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex gap-4 items-center">
        <input
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
          type="text"
          placeholder="Buscar por N° factura, cliente, método de pago o estado..."
          value={saleSearch}
          onChange={e => setSaleSearch(e.target.value)}
        />
        {saleSearch && (
          <button
            type="button"
            onClick={() => setSaleSearch('')}
            className="text-xs bg-slate-100 text-slate-600 hover:bg-slate-200 px-4 py-2 rounded-lg font-medium cursor-pointer"
          >
            Limpiar
          </button>
        )}
      </div>

      <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm">
        <table className="w-full text-left text-sm text-slate-600 border-collapse">
          <thead className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="p-4">N° Factura</th>
              <th className="p-4">Fecha</th>
              <th className="p-4">Cliente</th>
              <th className="p-4">Método</th>
              <th className="p-4">Total</th>
              <th className="p-4">Estado</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loadingSales ? (
              <tr><td colSpan="7" className="p-8 text-center text-slate-400">Consultando base de datos...</td></tr>
            ) : filteredSales.length === 0 ? (
              <tr><td colSpan="7" className="p-8 text-center text-slate-400">No hay ventas registradas aún</td></tr>
            ) : (
              filteredSales.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-4 font-bold text-blue-600 font-mono">{s.saleNumber || `VTA-${s.id}`}</td>
                  <td className="p-4 text-slate-500">{formatDateTime(s.createdAt)}</td>
                  <td className="p-4 font-medium text-slate-900">{s.customer?.name || 'Consumidor final'}</td>
                  <td className="p-4">{paymentLabels[s.paymentMethod] || s.paymentMethod}</td>
                  <td className="p-4 font-bold text-slate-900">{formatCurrency(s.total)}</td>
                  <td className="p-4">
                    <span className={statusColors[s.status] || statusColors.COMPLETED}>
                      {statusLabels[s.status] || s.status}
                    </span>
                  </td>
                  <td className="p-4 text-right flex items-center justify-end gap-2">
                    <button
                      onClick={() => printTicket(s.id)}
                      className="text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-medium px-3 py-1.5 rounded-lg transition cursor-pointer"
                      title="Imprimir ticket"
                    >
                      🧾 Imprimir
                    </button>
                    <button
                      onClick={() => {
                        setSelectedSale(s)
                        setShowDetailModal(true)
                      }}
                      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium px-3 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      Ver Detalle
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-4xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Generar Venta</h2>
                <span className="text-xs text-slate-400">Sucursal Central · Caja #1</span>
              </div>
              <button type="button" onClick={resetModal} className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Buscar Producto</label>
                <input
                  type="text"
                  placeholder="Escribe código de barra o nombre..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {filteredProducts.length > 0 && (
                  <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-xl mt-1 shadow-xl z-20 overflow-hidden max-h-56 overflow-y-auto">
                    {filteredProducts.map(p => (
                      <div
                        key={p.id}
                        onClick={() => addProduct(p)}
                        className="p-3 hover:bg-slate-50 cursor-pointer flex justify-between items-center text-sm border-b last:border-b-0"
                      >
                        <span>
                          <strong className="text-slate-800">{p.name}</strong> <span className="text-xs text-slate-400 font-mono">({p.code})</span> — Stock: {getStock(p.id)}
                        </span>
                        <span className="font-bold text-blue-600">{formatCurrency(p.salePrice)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 min-h-[140px]">
                {details.length === 0 ? (
                  <p className="text-center text-slate-400 text-xs py-10">El carrito está esperando productos</p>
                ) : (
                  <div className="space-y-2">
                    {details.map(d => (
                      <div key={d.productId} className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-slate-200/60 shadow-2xs text-sm">
                        <div className="truncate pr-2">
                          <span className="font-semibold text-slate-800 block truncate">{d.productName}</span>
                          <span className="text-xs text-slate-400 font-mono">{d.productCode} · {formatCurrency(d.price)} c/u</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <input
                            type="number"
                            min="1"
                            max={d.stock}
                            value={d.quantity}
                            onChange={(e) => updateQty(d.productId, Number(e.target.value))}
                            className="w-16 border border-slate-200 rounded-lg text-center py-1 font-bold"
                          />
                          <span className="font-bold text-slate-900 min-w-[70px] text-right">{formatCurrency(d.price * d.quantity)}</span>
                          <button type="button" onClick={() => removeDetail(d.productId)} className="text-red-500 hover:text-red-700 font-bold px-2 cursor-pointer">×</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Cliente</label>
                  <div className="flex gap-2">
                    <select
                      value={form.customerId}
                      onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-sm bg-white"
                    >
                      <option value="">Consumidor Final</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <button type="button" onClick={() => setShowCustomerModal(true)} className="bg-emerald-600 text-white px-3.5 py-1 rounded-xl font-bold text-base cursor-pointer">+</button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Método de Pago</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm bg-white"
                  >
                    <option value="CASH">Efectivo</option>
                    <option value="CARD">Tarjeta</option>
                    <option value="TRANSFER">Transferencia</option>
                    <option value="CREDIT">Crédito</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Descuento ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm"
                  />
                </div>
                {form.paymentMethod === 'CASH' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Paga con</label>
                      <input
                        type="number"
                        step="0.01"
                        value={form.amountPaid}
                        onChange={(e) => setForm({ ...form, amountPaid: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Cambio</label>
                      <div className="p-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-bold text-base">
                        {formatCurrency(change)}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-between items-center bg-slate-900 text-white p-4 rounded-xl">
                <div>
                  <span className="text-xs text-slate-400 block uppercase font-semibold">Total a Liquidar</span>
                  <span className="text-2xl font-extrabold">{formatCurrency(total)}</span>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={resetModal} className="px-4 py-2 text-sm text-slate-300 cursor-pointer">Cancelar</button>
                  <button type="submit" disabled={createSale.isPending} className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-2.5 rounded-xl text-sm cursor-pointer">
                    {createSale.isPending ? 'Guardando...' : 'Completar Venta'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCustomerModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-60">
          <div className="bg-white rounded-2xl w-full max-w-sm p-5 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 mb-3">Nuevo Cliente Rápido</h3>
            <form onSubmit={(e) => { e.preventDefault(); createCustomer.mutate(customerForm) }} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Nombre completo *"
                value={customerForm.name}
                onChange={e => setCustomerForm({ ...customerForm, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Teléfono"
                value={customerForm.phone}
                onChange={e => setCustomerForm({ ...customerForm, phone: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCustomerModal(false)} className="px-3 py-1.5 text-xs text-slate-500 cursor-pointer">Cancelar</button>
                <button type="submit" className="bg-emerald-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailModal && selectedSale && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Factura #{selectedSale.saleNumber || selectedSale.id}</h3>
            <p className="text-xs text-slate-500 mb-4">Cliente: {selectedSale.customer?.name || 'Consumidor Final'}</p>

            <div className="border-t border-b border-dashed border-slate-200 py-3 my-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Fecha:</span><span>{formatDateTime(selectedSale.createdAt)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Método de pago:</span><span>{paymentLabels[selectedSale.paymentMethod] || selectedSale.paymentMethod}</span></div>
              <div className="flex justify-between pt-2 border-t border-slate-100 font-bold text-base text-slate-900">
                <span>Total pagado:</span>
                <span className="text-blue-600">{formatCurrency(selectedSale.total)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => printTicket(selectedSale.id)}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-semibold text-sm transition cursor-pointer"
              >
                🖨️ Imprimir Ticket
              </button>
              <button
                onClick={() => { setSelectedSale(null); setShowDetailModal(false) }}
                className="px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl font-semibold text-sm transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Sales