import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../app'
import { pool } from '../config/database'
import { signAccessToken } from '../utils/jwt'

let userId: number
let token: string

beforeAll(async () => {
  const hash = await bcrypt.hash('TestPassword!2026', 10)
  const r = await pool.query(
    `INSERT INTO users (name, email, password_hash, platform_role, is_active)
     VALUES ($1, $2, $3, 'User', TRUE) RETURNING id, token_version`,
    ['Templates User', `tpl-user-${Date.now()}@test.local`, hash],
  )
  userId = Number(r.rows[0].id)
  token = signAccessToken(userId, Number(r.rows[0].token_version))
})

afterAll(async () => {
  await pool.query('UPDATE users SET is_active = FALSE WHERE id = $1', [userId])
})

describe('GET /api/templates', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/templates')
    expect(res.status).toBe(401)
  })

  it('returns both seeded templates for an authenticated user', async () => {
    const res = await request(app)
      .get('/api/templates')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(2)
    expect(res.body.data.map((t: { key: string }) => t.key)).toEqual([
      'node-template',
      'python-template',
    ])
  })
})
