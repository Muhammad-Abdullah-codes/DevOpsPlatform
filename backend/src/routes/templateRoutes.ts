import { Router } from 'express'
import { pool } from '../config/database'
import { authenticate } from '../middleware/authenticate'

const router = Router()

router.get('/', authenticate, async (_req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, key, name, description, language FROM templates ORDER BY key ASC',
    )
    const templates = result.rows.map((r) => ({
      id: Number(r.id),
      key: r.key as string,
      name: r.name as string,
      description: r.description as string,
      language: r.language as string,
    }))
    res.status(200).json({ status: 'success', data: templates })
  } catch (err) {
    next(err)
  }
})

export default router
