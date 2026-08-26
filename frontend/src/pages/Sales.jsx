import { useState, useEffect } from 'react'

export default function Sales() {
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetch('http://localhost:3000/api/sales')
      .then(res => res.json())
      .then(data => {
        setSales(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(() => {
        setSales([])
        setLoading(false)
      })
  }, [])

  const filteredSales = sales.filter(s => 
    s.saleNumber?.toLowerCase().includes(search.toLowerCase()) ||
    s.customer?.name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0, color: '#0f172a' }}>Módulo de Ventas</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '14px' }}>Gestión y registro de transacciones</p>
        </div>
        <button 
          onClick={() => alert('Abrir modal de venta')}
          style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}
        >
          + Nueva Venta
        </button>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <input 
          type="text" 
          placeholder="Buscar por ticket o cliente..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
        />
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '12px', textTransform: 'uppercase' }}>
              <th style={{ padding: '12px 16px' }}>Ticket</th>
              <th style={{ padding: '12px 16px' }}>Cliente</th>
              <th style={{ padding: '12px 16px' }}>Método</th>
              <th style={{ padding: '12px 16px' }}>Total</th>
              <th style={{ padding: '12px 16px' }}>Estado</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>Cargando ventas...</td></tr>
            ) : filteredSales.length === 0 ? (
              <tr><td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>No hay ventas registradas</td></tr>
            ) : (
              filteredSales.map((s) => (
                <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px', fontWeight: '600', color: '#2563eb' }}>{s.saleNumber || '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#1e293b' }}>{s.customer?.name || 'Consumidor Final'}</td>
                  <td style={{ padding: '12px 16px', color: '#475569' }}>{s.paymentMethod || 'Efectivo'}</td>
                  <td style={{ padding: '12px 16px', fontWeight: '700', color: '#0f172a' }}>${Number(s.total || 0).toFixed(2)}</td>
                  <td style={{ padding: '12px 16px', color: '#16a34a', fontWeight: '600' }}>{s.status || 'COMPLETADA'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}