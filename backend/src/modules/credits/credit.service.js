import prisma from '../../config/prisma.js'

export const getCredits = async (companyId) => {
  return await prisma.credit.findMany({
    where: { companyId },
    include: {
      customer: true,
      sale: true,
      payments: true
    },
    orderBy: { createdAt: 'desc' }
  })
}

export const payCredit = async (creditId, amount, paymentMethod) => {
  const payAmount = Number(amount || 0)
  if (payAmount <= 0) throw new Error('El monto a abonar debe ser mayor a 0')

  const credit = await prisma.credit.findUnique({ where: { id: Number(creditId) } })
  if (!credit) throw new Error('Crédito no encontrado')

  const newAmountPaid = Number(credit.amountPaid) + payAmount
  const newBalance = Math.max(0, Number(credit.totalAmount) - newAmountPaid)
  const newStatus = newBalance === 0 ? 'PAID' : 'PARTIAL'

  return await prisma.$transaction(async (tx) => {
    await tx.creditPayment.create({
      data: {
        creditId: Number(creditId),
        amount: payAmount,
        paymentMethod: paymentMethod || 'CASH'
      }
    })

    return await tx.credit.update({
      where: { id: Number(creditId) },
      data: {
        amountPaid: newAmountPaid,
        balance: newBalance,
        status: newStatus
      }
    })
  })
}