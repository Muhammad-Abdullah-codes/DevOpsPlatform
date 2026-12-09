import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { loginUser } from '../services/authService'
import { AppError } from '../utils/AppError'

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
})

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      throw new AppError(400, 'Validation failed', parsed.error.issues)
    }

    const result = await loginUser(parsed.data.email, parsed.data.password)

    res.status(200).json({
      status: 'success',
      data: result,
    })
  } catch (err) {
    next(err)
  }
}
