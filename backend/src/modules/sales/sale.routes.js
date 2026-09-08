import { Router } from 'express'
import { getSales, createSale, downloadSalePdf } from './sale.controller.js'
import { authenticateToken } from '../../middlewares/auth.middleware.js'

const router = Router()

// Debe ir al inicio absoluto
router.get('/:id/pdf', authenticateToken, downloadSalePdf)

router.get('/', authenticateToken, getSales)
router.post('/', authenticateToken, createSale)

export default router