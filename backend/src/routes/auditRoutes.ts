import { Router } from 'express'
import { getAuditLogs } from '../controllers/auditController'
import { authenticate } from '../middleware/authenticate'
import { requireAdmin } from '../middleware/authorize'

const router = Router()

router.get('/', authenticate, requireAdmin, getAuditLogs)

export default router
