import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import prisma from '../../config/prisma.js'

const JWT_SECRET = process.env.JWT_SECRET || 'globalpos_super_secret_jwt_2026'

export const login = async (email, password) => {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    include: { company: true }
  })

  if (!user || !user.isActive) {
    throw new Error('Credenciales inválidas')
  }

  const isMatch = user.password.startsWith('$2')
    ? await bcrypt.compare(password, user.password)
    : user.password === password

  if (!isMatch) {
    throw new Error('Credenciales inválidas')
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

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
      businessName: user.company?.name || 'Comercio General'
    }
  }
}

export const registerBusiness = async ({ businessName, adminName, email, password }) => {
  const existing = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } })
  if (existing) throw new Error('El correo electrónico ya está registrado')

  const hashedPassword = await bcrypt.hash(password, 10)

  return await prisma.$transaction(async (tx) => {
    const company = await tx.company.create({ data: { name: businessName.trim() } })
    const branch = await tx.branch.create({ data: { name: 'Sucursal Central', companyId: company.id } })
    await tx.category.create({ data: { name: 'General', companyId: company.id } })

    const user = await tx.user.create({
      data: {
        name: adminName?.trim() || 'Administrador',
        email: email.trim().toLowerCase(),
        password: hashedPassword,
        role: 'ADMIN',
        companyId: company.id
      }
    })

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role, companyId: company.id },
      JWT_SECRET,
      { expiresIn: '12h' }
    )

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: company.id,
        businessName: company.name
      }
    }
  })
}