import { Router } from 'express'
import {
  deleteTeamMember,
  getTeam,
  getTeamMembers,
  getTeams,
  patchTeam,
  patchTeamMember,
  postTeam,
  postTeamMember,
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

router.get(
  '/:teamId/members',
  authenticate,
  requireTeamRole((req) => Number(req.params.teamId)),
  getTeamMembers,
)
router.post(
  '/:teamId/members',
  authenticate,
  requireTeamRole((req) => Number(req.params.teamId), ['Team Lead']),
  postTeamMember,
)
router.patch(
  '/:teamId/members/:userId',
  authenticate,
  requireAdmin,
  patchTeamMember,
)
router.delete(
  '/:teamId/members/:userId',
  authenticate,
  requireTeamRole((req) => Number(req.params.teamId), ['Team Lead']),
  deleteTeamMember,
)

export default router
