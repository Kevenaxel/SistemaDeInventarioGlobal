import React, { useState } from 'react'

export default function Login({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false)
  const [form, setForm] = useState({
    email: 'admin@globalpos.com',
    password: 'admin123',
    businessName: '',
    adminName: ''
  })
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setLoading(true)

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login'

    try {
      const res = await fetch(`http://localhost:3000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      const data = await res.json()

      if (!res.ok) {
        setErrorMsg(data.error || 'Credenciales inválidas')
      } else {
        localStorage.setItem('pos_token', data.token)
        localStorage.setItem('pos_user', JSON.stringify(data.user))
        onLoginSuccess(data.user)
      }
    } catch {
      setErrorMsg('No se pudo establecer conexión con el servidor')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4 font-sans text-xs">
      <div className="w-full max-w-sm bg-white border border-zinc-200 rounded p-6 shadow-xl">
        <div className="text-center mb-5">
          <div className="w-9 h-9 bg-zinc-900 text-white rounded flex items-center justify-center mx-auto mb-2 font-mono font-bold text-xs">
            POS
          </div>
          <h1 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">
            {isRegister ? 'Registro de Comercio' : 'Acceso a Terminal'}
          </h1>
          <p className="text-zinc-500 text-[11px] mt-0.5">Control de Inventario & ERP</p>
        </div>

        {errorMsg && (
          <div className="mb-3 p-2 bg-rose-50 border border-rose-200 text-rose-700 rounded font-medium flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="text-rose-500 hover:text-rose-800 font-bold ml-2"
            >
              ×
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {isRegister && (
            <>
              <div>
                <label className="block text-zinc-600 font-semibold mb-1 uppercase text-[10px]">Nombre del Negocio *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Ferretería Central"
                  value={form.businessName}
                  onChange={e => setForm({ ...form, businessName: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-zinc-300 rounded outline-none focus:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-zinc-600 font-semibold mb-1 uppercase text-[10px]">Nombre del Administrador *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Héctor Flores"
                  value={form.adminName}
                  onChange={e => setForm({ ...form, adminName: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-zinc-300 rounded outline-none focus:border-zinc-800"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-zinc-600 font-semibold mb-1 uppercase text-[10px]">Correo Electrónico *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-zinc-300 rounded outline-none focus:border-zinc-800"
            />
          </div>

          <div>
            <label className="block text-zinc-600 font-semibold mb-1 uppercase text-[10px]">Contraseña *</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-zinc-300 rounded outline-none focus:border-zinc-800"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded font-semibold transition disabled:opacity-50 mt-2 cursor-pointer"
          >
            {loading ? 'Validando...' : isRegister ? 'Crear Comercio' : 'Ingresar'}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-zinc-100 text-center">
          <button
            type="button"
            onClick={() => { setIsRegister(!isRegister); setErrorMsg('') }}
            className="text-[11px] text-zinc-500 hover:text-zinc-800 font-medium cursor-pointer"
          >
            {isRegister ? '¿Ya tienes cuenta? Inicia sesión' : '¿Comercio nuevo? Regístrate aquí'}
          </button>
        </div>
      </div>
    </div>
  )
}