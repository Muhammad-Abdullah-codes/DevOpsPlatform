import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../utils/AppError'

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: { status: string; message: string; errors?: unknown[] } = {
      status: 'error',
      message: err.message,
    }
    if (err.errors) {
      body.errors = err.errors
    }
    res.status(err.statusCode).json(body)
    return
  }

  res.status(500).json({
    status: 'error',
    message: 'Internal server error',
  })
}
