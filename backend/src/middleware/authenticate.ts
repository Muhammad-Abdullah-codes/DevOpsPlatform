import type { NextFunction, Request, Response } from 'express'
import { pool } from '../config/database'
import { AppError } from '../utils/AppError'
import { verifyAccessToken } from '../utils/jwt'

export interface AuthenticatedUser {
  id: number
  name: string
  email: string
  platformRole: 'Admin' | 'User'
  tokenVersion: number
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required')
    }

    const token = authHeader.slice('Bearer '.length).trim()
    if (!token) {
      throw new AppError(401, 'Authentication required')
    }

    let payload: { sub: string; tv: number }
    try {
      payload = verifyAccessToken(token)
    } catch {
      throw new AppError(401, 'Authentication required')
    }

    const userId = Number(payload.sub)
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError(401, 'Authentication required')
    }

    const userRes = await pool.query(
      `SELECT id, name, email, platform_role, is_active, token_version
       FROM users
       WHERE id = $1`,
      [userId],
    )

    if (userRes.rows.length === 0) {
      throw new AppError(401, 'Authentication required')
    }

    const row = userRes.rows[0]
    if (!row.is_active || Number(row.token_version) !== payload.tv) {
      throw new AppError(401, 'Authentication required')
    }

    req.user = {
      id: Number(row.id),
      name: row.name as string,
      email: row.email as string,
      platformRole: row.platform_role as 'Admin' | 'User',
      tokenVersion: Number(row.token_version),
    }

    next()
  } catch (err) {
    next(err)
  }
}
