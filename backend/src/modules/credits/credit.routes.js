import { Router } from 'express'
import { getCredits, payCredit } from './credit.controller.js'
import { authenticateToken } from '../../middlewares/auth.middleware.js'

const router = Router()

router.use(authenticateToken)
router.get('/', getCredits)
router.post('/:id/pay', payCredit)

export default router