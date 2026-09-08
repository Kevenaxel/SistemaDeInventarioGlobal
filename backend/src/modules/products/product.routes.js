import { Router } from 'express'
import { getProducts, createProduct } from './product.controller.js'
import { authenticateToken } from '../../middlewares/auth.middleware.js'

const router = Router()

router.use(authenticateToken)
router.get('/', getProducts)
router.post('/', createProduct)

export default router