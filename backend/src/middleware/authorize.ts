import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { pool } from '../config/database'
import { AppError } from '../utils/AppError'

export type TeamRole = 'Team Lead' | 'Developer'

declare global {
  namespace Express {
    interface Request {
      teamRole?: TeamRole
    }
  }
}

export function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    next(new AppError(401, 'Authentication required'))
    return
  }
  if (req.user.platformRole !== 'Admin') {
    next(new AppError(403, 'Forbidden'))
    return
  }
  next()
}

export async function getTeamMembershipRole(
  userId: number,
  teamId: number,
): Promise<TeamRole | null> {
  const res = await pool.query(
    `SELECT membership_role
     FROM team_members
     WHERE user_id = $1 AND team_id = $2`,
    [userId, teamId],
  )
  if (res.rows.length === 0) {
    return null
  }
  return res.rows[0].membership_role as TeamRole
}

export async function isTeamLeadOfAnyTeam(userId: number): Promise<boolean> {
  const res = await pool.query(
    `SELECT 1
     FROM team_members
     WHERE user_id = $1 AND membership_role = 'Team Lead'
     LIMIT 1`,
    [userId],
  )
  return res.rows.length > 0
}

export function requireTeamRole(
  resolveTeamId: (req: Request) => number | null | Promise<number | null>,
  allowedRoles: TeamRole[] = ['Team Lead', 'Developer'],
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required')
      }

      if (req.user.platformRole === 'Admin') {
        next()
        return
      }

      const teamId = await resolveTeamId(req)
      if (!teamId || !Number.isInteger(teamId) || teamId <= 0) {
        throw new AppError(404, 'Not found')
      }

      const role = await getTeamMembershipRole(req.user.id, teamId)
      if (!role || !allowedRoles.includes(role)) {
        throw new AppError(403, 'Forbidden')
      }

      req.teamRole = role
      next()
    } catch (err) {
      next(err)
    }
  }
}
