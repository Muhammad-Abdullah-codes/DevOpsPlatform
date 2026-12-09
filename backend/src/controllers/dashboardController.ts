import type { NextFunction, Request, Response } from 'express'
import { getDashboardSummary } from '../services/dashboardService'
import { AppError } from '../utils/AppError'

export async function getSummary(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required')
    }
    const summary = await getDashboardSummary(
      req.user.id,
      req.user.platformRole === 'Admin',
    )
    res.status(200).json({ status: 'success', data: summary })
  } catch (err) {
    next(err)
  }
}
