import * as authService from './auth.service.js'

export const login = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).json({ error: 'Correo y contraseña requeridos' })

    const result = await authService.login(email, password)
    res.json(result)
  } catch (error) {
    res.status(401).json({ error: error.message || 'Error de autenticación' })
  }
}

export const register = async (req, res) => {
  try {
    const result = await authService.registerBusiness(req.body)
    res.status(201).json(result)
  } catch (error) {
    res.status(400).json({ error: error.message || 'Error al registrar comercio' })
  }
}