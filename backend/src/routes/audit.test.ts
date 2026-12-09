import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../app'
import { pool } from '../config/database'
import { signAccessToken } from '../utils/jwt'

const suffix = Date.now()
const ADMIN_EMAIL = `audit-admin-${suffix}@test.local`
const USER_EMAIL = `audit-user-${suffix}@test.local`
const PASSWORD = 'AuditTestPassword!2026'

let adminId: number
let userId: number
let adminToken: string
let userToken: string

beforeAll(async () => {
  const hash = await bcrypt.hash(PASSWORD, 10)
  const a = await pool.query(
    `INSERT INTO users (name, email, password_hash, platform_role, is_active)
     VALUES ($1, $2, $3, 'Admin', TRUE) RETURNING id, token_version`,
    ['Audit Admin', ADMIN_EMAIL, hash],
  )
  const u = await pool.query(
    `INSERT INTO users (name, email, password_hash, platform_role, is_active)
     VALUES ($1, $2, $3, 'User', TRUE) RETURNING id, token_version`,
    ['Audit User', USER_EMAIL, hash],
  )
  adminId = Number(a.rows[0].id)
  userId = Number(u.rows[0].id)
  adminToken = signAccessToken(adminId, Number(a.rows[0].token_version))
  userToken = signAccessToken(userId, Number(u.rows[0].token_version))
})

afterAll(async () => {
  // Note: audit_logs is append-only (no DELETE); leave user rows deactivated so FK remains valid
  await pool.query(
    'UPDATE users SET is_active = FALSE WHERE id = ANY($1::bigint[])',
    [[adminId, userId]],
  )
})

describe('Audit logging and GET /api/audit-logs', () => {
  it('returns 401 without a token and 403 for a non-Admin', async () => {
    const noToken = await request(app).get('/api/audit-logs')
    expect(noToken.status).toBe(401)

    const nonAdmin = await request(app)
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${userToken}`)
    expect(nonAdmin.status).toBe(403)
  })

  it('records login, login_failed and logout events and returns them to Admin', async () => {
    const failedRes = await request(app)
      .post('/api/auth/login')
      .send({ email: USER_EMAIL, password: 'WrongPassword!123' })
    expect(failedRes.status).toBe(401)

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: USER_EMAIL, password: PASSWORD })
    expect(loginRes.status).toBe(200)
    const freshToken = loginRes.body.data.token

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${freshToken}`)
    expect(logoutRes.status).toBe(204)

    const logsRes = await request(app)
      .get('/api/audit-logs?limit=50')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(logsRes.status).toBe(200)
    expect(logsRes.body.status).toBe('success')

    const userEvents = (logsRes.body.data as Array<{ userId: number | null; action: string; details: Record<string, unknown> }>).filter(
      (e) => e.userId === userId,
    )
    const actions = userEvents.map((e) => e.action)
    expect(actions).toContain('login_failed')
    expect(actions).toContain('login')
    expect(actions).toContain('logout')

    // Ensure no password or token leaked into details
    expect(JSON.stringify(userEvents)).not.toContain(PASSWORD)
    expect(JSON.stringify(userEvents)).not.toContain(freshToken)
  })
})
