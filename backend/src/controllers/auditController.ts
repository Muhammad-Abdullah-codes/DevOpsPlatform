import type { NextFunction, Request, Response } from 'express'
import { listAuditLogs } from '../services/auditService'

export async function getAuditLogs(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 100
    const offset = req.query.offset ? Number(req.query.offset) : 0
    const logs = await listAuditLogs(
      Number.isFinite(limit) ? limit : 100,
      Number.isFinite(offset) ? offset : 0,
    )

    res.status(200).json({
      status: 'success',
      data: logs,
    })
  } catch (err) {
    next(err)
  }
}
