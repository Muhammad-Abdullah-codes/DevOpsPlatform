import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { login, logout, me } from '../controllers/authController'
import { authenticate } from '../middleware/authenticate'

const router = Router()

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many login attempts, please try again later',
  },
})

router.post('/login', loginRateLimiter, login)
router.get('/me', authenticate, me)
router.post('/logout', authenticate, logout)

export default router
