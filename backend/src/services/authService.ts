import bcrypt from 'bcrypt'
import { pool } from '../config/database'
import { AppError } from '../utils/AppError'
import { signAccessToken } from '../utils/jwt'
import { recordAuditLog } from './auditService'

export interface UserMembership {
  teamId: number
  teamName: string
  role: 'Team Lead' | 'Developer'
}

export interface UserSummary {
  id: number
  name: string
  email: string
  platformRole: 'Admin' | 'User'
  memberships: UserMembership[]
}

export interface LoginResult {
  token: string
  user: UserSummary
}

export async function getUserMemberships(
  userId: number,
): Promise<UserMembership[]> {
  const res = await pool.query(
    `SELECT tm.team_id, t.name AS team_name, tm.membership_role
     FROM team_members tm
     JOIN teams t ON t.id = tm.team_id
     WHERE tm.user_id = $1
     ORDER BY t.name ASC`,
    [userId],
  )

  return res.rows.map((row) => ({
    teamId: Number(row.team_id),
    teamName: row.team_name as string,
    role: row.membership_role as 'Team Lead' | 'Developer',
  }))
}

export async function loginUser(
  email: string,
  password: string,
): Promise<LoginResult> {
  const normalizedEmail = email.trim().toLowerCase()

  const userRes = await pool.query(
    `SELECT id, name, email, password_hash, platform_role, is_active, token_version
     FROM users
     WHERE email = $1`,
    [normalizedEmail],
  )

  if (userRes.rows.length === 0) {
    await recordAuditLog({
      userId: null,
      action: 'login_failed',
      entityType: 'user',
      details: { email: normalizedEmail, reason: 'unknown_email' },
    })
    throw new AppError(401, 'Invalid credentials')
  }

  const row = userRes.rows[0]
  const userId = Number(row.id)

  if (!row.is_active) {
    await recordAuditLog({
      userId,
      action: 'login_failed',
      entityType: 'user',
      entityId: String(userId),
      details: { email: normalizedEmail, reason: 'inactive_user' },
    })
    throw new AppError(401, 'Invalid credentials')
  }

  const passwordValid = await bcrypt.compare(password, row.password_hash)
  if (!passwordValid) {
    await recordAuditLog({
      userId,
      action: 'login_failed',
      entityType: 'user',
      entityId: String(userId),
      details: { email: normalizedEmail, reason: 'invalid_password' },
    })
    throw new AppError(401, 'Invalid credentials')
  }

  const memberships = await getUserMemberships(userId)
  const token = signAccessToken(userId, Number(row.token_version))

  await recordAuditLog({
    userId,
    action: 'login',
    entityType: 'user',
    entityId: String(userId),
    details: { email: normalizedEmail },
  })

  return {
    token,
    user: {
      id: userId,
      name: row.name as string,
      email: row.email as string,
      platformRole: row.platform_role as 'Admin' | 'User',
      memberships,
    },
  }
}

export async function getCurrentUser(userId: number): Promise<UserSummary> {
  const userRes = await pool.query(
    `SELECT id, name, email, platform_role
     FROM users
     WHERE id = $1 AND is_active = TRUE`,
    [userId],
  )

  if (userRes.rows.length === 0) {
    throw new AppError(401, 'Authentication required')
  }

  const row = userRes.rows[0]
  const memberships = await getUserMemberships(userId)

  return {
    id: Number(row.id),
    name: row.name as string,
    email: row.email as string,
    platformRole: row.platform_role as 'Admin' | 'User',
    memberships,
  }
}

export async function logoutUser(userId: number): Promise<void> {
  await pool.query(
    'UPDATE users SET token_version = token_version + 1 WHERE id = $1',
    [userId],
  )
  await recordAuditLog({
    userId,
    action: 'logout',
    entityType: 'user',
    entityId: String(userId),
    details: {},
  })
}
