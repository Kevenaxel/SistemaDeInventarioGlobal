import prisma from '../../config/prisma.js'

export const getInventory = async (companyId, branchId) => {
  return await prisma.inventory.findMany({
    where: {
      branchId: Number(branchId) || 1,
      product: { companyId }
    },
    include: { product: true }
  })
}