// Endpoint para Abonar a la Cuenta General (Abono Global automático)
export const payGlobalCredit = async (req, res, next) => {
  try {
    const { customerId, amount, paymentMethod } = req.body
    let remainingAmount = Number(amount)

    if (!customerId || remainingAmount <= 0) {
      return res.status(400).json({ error: 'Cliente y monto válido son requeridos' })
    }

    // 1. Buscamos todas las deudas pendientes o parciales del cliente (de la más vieja a la más nueva)
    const pendingCredits = await prisma.credit.findMany({
      where: {
        customerId: Number(customerId),
        status: { in: ['PENDING', 'PARTIAL'] }
      },
      orderBy: { createdAt: 'asc' }
    })

    if (pendingCredits.length === 0) {
      return res.status(400).json({ error: 'El cliente no tiene créditos pendientes' })
    }

    // 2. Aplicamos el dinero en cascada mediante una transacción interactiva de Prisma
    await prisma.$transaction(async (tx) => {
      for (const cred of pendingCredits) {
        if (remainingAmount <= 0) break

        const currentBalance = Number(cred.balance)
        const paymentForThisDebt = Math.min(remainingAmount, currentBalance)

        const newAmountPaid = Number(cred.amountPaid) + paymentForThisDebt
        const newBalance = currentBalance - paymentForThisDebt
        const newStatus = newBalance <= 0 ? 'PAID' : 'PARTIAL'

        // Registramos el pago individual en el historial de abonos
        await tx.creditPayment.create({
          data: {
            creditId: cred.id,
            amount: paymentForThisDebt,
            paymentMethod: paymentMethod || 'CASH'
          }
        })

        // Actualizamos el estado de la factura de crédito
        await tx.credit.update({
          where: { id: cred.id },
          data: {
            amountPaid: newAmountPaid,
            balance: newBalance <= 0 ? 0 : newBalance,
            status: newStatus
          }
        })

        remainingAmount -= paymentForThisDebt
      }
    })

    res.json({ message: 'Abono global aplicado correctamente a las deudas del cliente' })
  } catch (error) {
    next(error)
  }
}