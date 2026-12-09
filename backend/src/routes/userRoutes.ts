import { Router } from 'express'
import {
  getUser,
  getUsers,
  patchUser,
  postUser,
} from '../controllers/userController'
import { authenticate } from '../middleware/authenticate'
import { requireAdmin } from '../middleware/authorize'

const router = Router()

router.get('/', authenticate, getUsers)
router.post('/', authenticate, requireAdmin, postUser)
router.get('/:userId', authenticate, getUser)
router.patch('/:userId', authenticate, requireAdmin, patchUser)

export default router
