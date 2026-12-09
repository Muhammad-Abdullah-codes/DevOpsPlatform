import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import {
  createTeam,
  getTeamById,
  listTeamsForUser,
  updateTeam,
} from '../services/teamService'
import { AppError } from '../utils/AppError'

const createTeamSchema = z.object({
  name: z.string().trim().min(1, 'Team name is required').max(120),
  description: z.string().max(500).optional(),
})

const patchTeamSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().max(500).optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.description !== undefined,
    { message: 'At least one field must be provided' },
  )

export async function getTeams(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required')
    }
    const teams = await listTeamsForUser(
      req.user.id,
      req.user.platformRole === 'Admin',
    )
    res.status(200).json({ status: 'success', data: teams })
  } catch (err) {
    next(err)
  }
}

export async function postTeam(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required')
    }
    const parsed = createTeamSchema.safeParse(req.body)
    if (!parsed.success) {
      throw new AppError(400, 'Validation failed', parsed.error.issues)
    }
    const created = await createTeam(req.user.id, parsed.data)
    res.status(201).json({ status: 'success', data: created })
  } catch (err) {
    next(err)
  }
}

export async function getTeam(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const teamId = Number(req.params.teamId)
    if (!Number.isInteger(teamId) || teamId <= 0) {
      throw new AppError(400, 'Invalid teamId')
    }
    const team = await getTeamById(teamId)
    res.status(200).json({ status: 'success', data: team })
  } catch (err) {
    next(err)
  }
}

export async function patchTeam(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required')
    }
    const teamId = Number(req.params.teamId)
    if (!Number.isInteger(teamId) || teamId <= 0) {
      throw new AppError(400, 'Invalid teamId')
    }
    const parsed = patchTeamSchema.safeParse(req.body)
    if (!parsed.success) {
      throw new AppError(400, 'Validation failed', parsed.error.issues)
    }
    const updated = await updateTeam(req.user.id, teamId, parsed.data)
    res.status(200).json({ status: 'success', data: updated })
  } catch (err) {
    next(err)
  }
}
