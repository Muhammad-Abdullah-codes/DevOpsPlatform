import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { isTeamLeadOfAnyTeam } from '../middleware/authorize'
import {
  createUser,
  getUserById,
  listAllUsers,
  listReducedActiveUsers,
  updateUser,
} from '../services/userService'
import { AppError } from '../utils/AppError'

const createUserSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  platformRole: z.enum(['Admin', 'User']),
})

const patchUserSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    platformRole: z.enum(['Admin', 'User']).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.platformRole !== undefined ||
      data.isActive !== undefined,
    { message: 'At least one field must be provided' },
  )

export async function getUsers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required')
    }

    if (req.user.platformRole === 'Admin') {
      const users = await listAllUsers()
      res.status(200).json({ status: 'success', data: users })
      return
    }

    const isLead = await isTeamLeadOfAnyTeam(req.user.id)
    if (!isLead) {
      throw new AppError(403, 'Forbidden')
    }

    const users = await listReducedActiveUsers()
    res.status(200).json({ status: 'success', data: users })
  } catch (err) {
    next(err)
  }
}

export async function postUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required')
    }
    const parsed = createUserSchema.safeParse(req.body)
    if (!parsed.success) {
      throw new AppError(400, 'Validation failed', parsed.error.issues)
    }
    const created = await createUser(req.user.id, parsed.data)
    res.status(201).json({ status: 'success', data: created })
  } catch (err) {
    next(err)
  }
}

export async function getUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required')
    }
    const userId = Number(req.params.userId)
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError(400, 'Invalid userId')
    }
    if (req.user.platformRole !== 'Admin' && req.user.id !== userId) {
      throw new AppError(403, 'Forbidden')
    }
    const user = await getUserById(userId)
    res.status(200).json({ status: 'success', data: user })
  } catch (err) {
    next(err)
  }
}

export async function patchUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required')
    }
    const userId = Number(req.params.userId)
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError(400, 'Invalid userId')
    }
    const parsed = patchUserSchema.safeParse(req.body)
    if (!parsed.success) {
      throw new AppError(400, 'Validation failed', parsed.error.issues)
    }
    const updated = await updateUser(req.user.id, userId, parsed.data)
    res.status(200).json({ status: 'success', data: updated })
  } catch (err) {
    next(err)
  }
}
