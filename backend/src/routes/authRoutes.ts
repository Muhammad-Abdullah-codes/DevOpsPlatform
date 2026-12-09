import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { login } from '../controllers/authController'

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

export default router
