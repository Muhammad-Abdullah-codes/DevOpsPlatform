import { Router } from 'express'
import { getSummary } from '../controllers/dashboardController'
import { authenticate } from '../middleware/authenticate'

const router = Router()

router.get('/summary', authenticate, getSummary)

export default router
