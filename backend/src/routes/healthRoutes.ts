import { Router } from 'express'
import { checkDatabaseHealth } from '../config/database'

const router = Router()

router.get('/', async (_req, res) => {
  const dbConnected = await checkDatabaseHealth()

  if (!dbConnected) {
    res.status(503).json({
      status: 'error',
      message: 'Database unavailable',
      database: 'disconnected',
    })
    return
  }

  res.status(200).json({
    status: 'success',
    message: 'DevOps Platform API is running',
    database: 'connected',
  })
})

export default router
