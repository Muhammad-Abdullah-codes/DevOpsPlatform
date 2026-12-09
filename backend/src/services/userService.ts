import bcrypt from 'bcrypt'
import { pool } from '../config/database'
import { AppError } from '../utils/AppError'
import { recordAuditLog } from './auditService'
import { getUserMemberships, type UserMembership } from './authService'

const BCRYPT_ROUNDS = 12

export interface FullUserRecord {
  id: number
  name: string
  email: string
  platformRole: 'Admin' | 'User'
  isActive: boolean
  createdAt: string
}

export interface ReducedUserRecord {
  id: number
  name: string
  email: string
}

export interface UserDetailRecord extends FullUserRecord {
  memberships: UserMembership[]
}

export async function listAllUsers(): Promise<FullUserRecord[]> {
  const res = await pool.query(
    `SELECT id, name, email, platform_role, is_active, created_at
     FROM users
     ORDER BY id ASC`,
  )
  return res.rows.map((r) => ({
    id: Number(r.id),
    name: r.name as string,
    email: r.email as string,
    platformRole: r.platform_role as 'Admin' | 'User',
    isActive: Boolean(r.is_active),
    createdAt: new Date(r.created_at).toISOString(),
  }))
}

export async function listReducedActiveUsers(): Promise<ReducedUserRecord[]> {
  const res = await pool.query(
    `SELECT id, name, email
     FROM users
     WHERE is_active = TRUE
     ORDER BY name ASC, id ASC`,
  )
  return res.rows.map((r) => ({
    id: Number(r.id),
    name: r.name as string,
    email: r.email as string,
  }))
}

export async function getUserById(userId: number): Promise<UserDetailRecord> {
  const res = await pool.query(
    `SELECT id, name, email, platform_role, is_active, created_at
     FROM users
     WHERE id = $1`,
    [userId],
  )
  if (res.rows.length === 0) {
    throw new AppError(404, 'Not found')
  }
  const r = res.rows[0]
  const memberships = await getUserMemberships(userId)
  return {
    id: Number(r.id),
    name: r.name as string,
    email: r.email as string,
    platformRole: r.platform_role as 'Admin' | 'User',
    isActive: Boolean(r.is_active),
    createdAt: new Date(r.created_at).toISOString(),
    memberships,
  }
}

export async function createUser(
  actorId: number,
  input: {
    name: string
    email: string
    password: string
    platformRole: 'Admin' | 'User'
  },
): Promise<FullUserRecord> {
  const normalizedEmail = input.email.trim().toLowerCase()
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [
    normalizedEmail,
  ])
  if (existing.rows.length > 0) {
    throw new AppError(409, 'A user with this email already exists')
  }

  const hash = await bcrypt.hash(input.password, BCRYPT_ROUNDS)
  const res = await pool.query(
    `INSERT INTO users (name, email, password_hash, platform_role, is_active)
     VALUES ($1, $2, $3, $4, TRUE)
     RETURNING id, name, email, platform_role, is_active, created_at`,
    [input.name.trim(), normalizedEmail, hash, input.platformRole],
  )
  const r = res.rows[0]
  const createdId = Number(r.id)

  await recordAuditLog({
    userId: actorId,
    action: 'user_created',
    entityType: 'user',
    entityId: String(createdId),
    details: { email: normalizedEmail, platformRole: input.platformRole },
  })

  return {
    id: createdId,
    name: r.name as string,
    email: r.email as string,
    platformRole: r.platform_role as 'Admin' | 'User',
    isActive: Boolean(r.is_active),
    createdAt: new Date(r.created_at).toISOString(),
  }
}

export async function updateUser(
  actorId: number,
  targetUserId: number,
  patch: {
    name?: string
    platformRole?: 'Admin' | 'User'
    isActive?: boolean
  },
): Promise<FullUserRecord> {
  if (actorId === targetUserId) {
    if (patch.platformRole !== undefined && patch.platformRole !== 'Admin') {
      throw new AppError(400, 'An Admin cannot remove their own Admin role')
    }
    if (patch.isActive === false) {
      throw new AppError(400, 'An Admin cannot deactivate themself')
    }
  }

  const currentRes = await pool.query(
    'SELECT id, name, email, platform_role, is_active FROM users WHERE id = $1',
    [targetUserId],
  )
  if (currentRes.rows.length === 0) {
    throw new AppError(404, 'Not found')
  }

  const cur = currentRes.rows[0]
  const nextName = patch.name !== undefined ? patch.name.trim() : (cur.name as string)
  const nextRole = patch.platformRole ?? (cur.platform_role as 'Admin' | 'User')
  const nextActive = patch.isActive ?? Boolean(cur.is_active)

  const res = await pool.query(
    `UPDATE users
     SET name = $1, platform_role = $2, is_active = $3
     WHERE id = $4
     RETURNING id, name, email, platform_role, is_active, created_at`,
    [nextName, nextRole, nextActive, targetUserId],
  )
  const r = res.rows[0]

  await recordAuditLog({
    userId: actorId,
    action: 'user_updated',
    entityType: 'user',
    entityId: String(targetUserId),
    details: { platformRole: nextRole, isActive: nextActive },
  })

  return {
    id: Number(r.id),
    name: r.name as string,
    email: r.email as string,
    platformRole: r.platform_role as 'Admin' | 'User',
    isActive: Boolean(r.is_active),
    createdAt: new Date(r.created_at).toISOString(),
  }
}
