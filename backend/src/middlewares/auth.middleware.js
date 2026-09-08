import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'globalpos_super_secret_jwt_2026'

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({ error: 'Token de autorización requerido' })
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Sesión expirada o token inválido' })
    }
    req.user = user // { id, name, email, role, companyId }
    next()
  })
}