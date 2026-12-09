import { Router } from 'express'

const router = Router()

router.get('/', (_req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'DevOps Platform API is running',
  })
})

export default router
