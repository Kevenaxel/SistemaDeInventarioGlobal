import { Router } from 'express'
import { getInventory } from './inventory.controller.js'
import { authenticateToken } from '../../middlewares/auth.middleware.js'

const router = Router()

router.use(authenticateToken)
router.get('/', getInventory)

export default router