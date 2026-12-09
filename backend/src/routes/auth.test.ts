import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../app'
import { pool } from '../config/database'

const TEST_EMAIL = `auth-test-${Date.now()}@devops-platform.local`
const TEST_PASSWORD = 'ValidTestPassword!2026'
let testUserId: number

beforeAll(async () => {
  const hash = await bcrypt.hash(TEST_PASSWORD, 10)
  const res = await pool.query(
    `INSERT INTO users (name, email, password_hash, platform_role, is_active)
     VALUES ($1, $2, $3, 'User', TRUE)
     RETURNING id`,
    ['Auth Test User', TEST_EMAIL, hash],
  )
  testUserId = Number(res.rows[0].id)
})

afterAll(async () => {
  if (testUserId) {
    await pool.query('UPDATE users SET is_active = FALSE WHERE id = $1', [
      testUserId,
    ])
  }
})

describe('POST /api/auth/login', () => {
  it('returns 200 with a JWT and user summary for valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD })

    expect(res.status).toBe(200)
    expect(res.body.status).toBe('success')
    expect(typeof res.body.data.token).toBe('string')
    expect(res.body.data.user).toEqual({
      id: testUserId,
      name: 'Auth Test User',
      email: TEST_EMAIL,
      platformRole: 'User',
      memberships: [],
    })
  })

  it('returns 401 Invalid credentials for wrong password (TC-07)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: 'WrongPassword!123' })

    expect(res.status).toBe(401)
    expect(res.body).toEqual({
      status: 'error',
      message: 'Invalid credentials',
    })
  })

  it('returns 401 Invalid credentials for unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@devops-platform.local', password: TEST_PASSWORD })

    expect(res.status).toBe(401)
    expect(res.body).toEqual({
      status: 'error',
      message: 'Invalid credentials',
    })
  })

  it('returns 400 when request body fails validation', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: '' })

    expect(res.status).toBe(400)
    expect(res.body.status).toBe('error')
    expect(Array.isArray(res.body.errors)).toBe(true)
  })
})

describe('Token validation, /api/auth/me and /api/auth/logout', () => {
  it('returns 401 when no token is provided (TC-08)', async () => {
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
    expect(res.body).toEqual({
      status: 'error',
      message: 'Authentication required',
    })
  })

  it('returns 401 for a malformed token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-valid-jwt')
    expect(res.status).toBe(401)
  })

  it('returns 401 for an expired token', async () => {
    const expiredToken = jwt.sign(
      { sub: String(testUserId), tv: 1 },
      process.env.JWT_SECRET as string,
      { expiresIn: -10 },
    )
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)
    expect(res.status).toBe(401)
  })

  it('returns 200 on /api/auth/me for a valid token', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD })
    const token = loginRes.body.data.token

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)

    expect(meRes.status).toBe(200)
    expect(meRes.body.data).toEqual({
      id: testUserId,
      name: 'Auth Test User',
      email: TEST_EMAIL,
      platformRole: 'User',
      memberships: [],
    })
  })

  it('returns 401 for a deactivated user even with an unexpired token', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD })
    const token = loginRes.body.data.token

    await pool.query('UPDATE users SET is_active = FALSE WHERE id = $1', [
      testUserId,
    ])
    try {
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
      expect(meRes.status).toBe(401)
    } finally {
      await pool.query('UPDATE users SET is_active = TRUE WHERE id = $1', [
        testUserId,
      ])
    }
  })

  it('revokes the token server-side on POST /api/auth/logout so reuse returns 401', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD })
    const token = loginRes.body.data.token

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
    expect(logoutRes.status).toBe(204)

    const reuseRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
    expect(reuseRes.status).toBe(401)
  })
})
