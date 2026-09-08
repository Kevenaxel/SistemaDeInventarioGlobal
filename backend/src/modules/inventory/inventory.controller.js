import * as inventoryService from './inventory.service.js'

export const getInventory = async (req, res) => {
  try {
    const { branchId } = req.query
    const inventory = await inventoryService.getInventory(req.user.companyId, branchId)
    res.json(inventory)
  } catch (error) {
    res.status(500).json({ error: 'Error al consultar inventario' })
  }
}