import { Router } from 'express'
import {
  getTeam,
  getTeams,
  patchTeam,
  postTeam,
} from '../controllers/teamController'
import { authenticate } from '../middleware/authenticate'
import { requireAdmin, requireTeamRole } from '../middleware/authorize'

const router = Router()

router.get('/', authenticate, getTeams)
router.post('/', authenticate, requireAdmin, postTeam)
router.get(
  '/:teamId',
  authenticate,
  requireTeamRole((req) => Number(req.params.teamId)),
  getTeam,
)
router.patch('/:teamId', authenticate, requireAdmin, patchTeam)

export default router
