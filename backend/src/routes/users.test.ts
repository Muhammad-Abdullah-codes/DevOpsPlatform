import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../app'
import { pool } from '../config/database'
import { signAccessToken } from '../utils/jwt'

const suffix = Date.now()
let adminId: number
let leadId: number
let devId: number
let createdUserId: number | null = null
let teamId: number

let adminToken: string
let leadToken: string
let devToken: string

beforeAll(async () => {
  const hash = await bcrypt.hash('TestPassword!2026', 10)
  const insertUser = async (name: string, email: string, role: 'Admin' | 'User') => {
    const r = await pool.query(
      `INSERT INTO users (name, email, password_hash, platform_role, is_active)
       VALUES ($1, $2, $3, $4, TRUE) RETURNING id, token_version`,
      [name, email, hash, role],
    )
    return { id: Number(r.rows[0].id), tv: Number(r.rows[0].token_version) }
  }

  const a = await insertUser('Users Admin', `users-admin-${suffix}@test.local`, 'Admin')
  const l = await insertUser('Users Lead', `users-lead-${suffix}@test.local`, 'User')
  const d = await insertUser('Users Dev', `users-dev-${suffix}@test.local`, 'User')
  adminId = a.id
  leadId = l.id
  devId = d.id
  adminToken = signAccessToken(a.id, a.tv)
  leadToken = signAccessToken(l.id, l.tv)
  devToken = signAccessToken(d.id, d.tv)

  const t = await pool.query(
    'INSERT INTO teams (name, description) VALUES ($1, $2) RETURNING id',
    [`Users Test Team ${suffix}`, 'Temp team'],
  )
  teamId = Number(t.rows[0].id)
  await pool.query(
    `INSERT INTO team_members (team_id, user_id, membership_role)
     VALUES ($1, $2, 'Team Lead'), ($1, $3, 'Developer')`,
    [teamId, leadId, devId],
  )
})

afterAll(async () => {
  await pool.query('DELETE FROM teams WHERE id = $1', [teamId])
  const ids = [adminId, leadId, devId]
  if (createdUserId) ids.push(createdUserId)
  await pool.query(
    'UPDATE users SET is_active = FALSE WHERE id = ANY($1::bigint[])',
    [ids],
  )
})

describe('Users API (/api/users)', () => {
  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/users')).status).toBe(401)
    expect((await request(app).post('/api/users').send({})).status).toBe(401)
    expect((await request(app).get(`/api/users/${devId}`)).status).toBe(401)
    expect((await request(app).patch(`/api/users/${devId}`).send({})).status).toBe(401)
  })

  it('allows Admin to create, list, get, and patch users, and rejects duplicate email with 409', async () => {
    const email = `created-user-${suffix}@test.local`
    const createRes = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'New Platform User',
        email,
        password: 'NewUserPass!2026',
        platformRole: 'User',
      })

    expect(createRes.status).toBe(201)
    expect(createRes.body.data.email).toBe(email)
    expect(createRes.body.data.platformRole).toBe('User')
    createdUserId = createRes.body.data.id

    const dupRes = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Duplicate',
        email,
        password: 'NewUserPass!2026',
        platformRole: 'User',
      })
    expect(dupRes.status).toBe(409)

    const listRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(listRes.status).toBe(200)
    const found = listRes.body.data.find((u: { id: number }) => u.id === createdUserId)
    expect(found).toBeDefined()
    expect(found.platformRole).toBe('User')
    expect(found.isActive).toBe(true)

    const getRes = await request(app)
      .get(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(getRes.status).toBe(200)
    expect(getRes.body.data.memberships).toEqual([])

    const patchRes = await request(app)
      .patch(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Renamed User', platformRole: 'Admin', isActive: false })
    expect(patchRes.status).toBe(200)
    expect(patchRes.body.data.name).toBe('Renamed User')
    expect(patchRes.body.data.platformRole).toBe('Admin')
    expect(patchRes.body.data.isActive).toBe(false)
  })

  it('gives a Team Lead only the reduced user list (id, name, email)', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${leadToken}`)

    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
    for (const u of res.body.data) {
      expect(Object.keys(u).sort()).toEqual(['email', 'id', 'name'])
    }
  })

  it('returns 403 for Developers on list and for non-Admins on create/patch/other-user get', async () => {
    expect(
      (await request(app).get('/api/users').set('Authorization', `Bearer ${devToken}`)).status,
    ).toBe(403)

    expect(
      (
        await request(app)
          .post('/api/users')
          .set('Authorization', `Bearer ${leadToken}`)
          .send({
            name: 'Forbidden',
            email: `forb-${suffix}@test.local`,
            password: 'Password!2026',
            platformRole: 'User',
          })
      ).status,
    ).toBe(403)

    expect(
      (
        await request(app)
          .patch(`/api/users/${devId}`)
          .set('Authorization', `Bearer ${leadToken}`)
          .send({ name: 'Nope' })
      ).status,
    ).toBe(403)

    expect(
      (
        await request(app)
          .get(`/api/users/${leadId}`)
          .set('Authorization', `Bearer ${devToken}`)
      ).status,
    ).toBe(403)

    // User can get themself
    expect(
      (
        await request(app)
          .get(`/api/users/${devId}`)
          .set('Authorization', `Bearer ${devToken}`)
      ).status,
    ).toBe(200)
  })

  it('prevents an Admin from demoting or deactivating themself', async () => {
    const demote = await request(app)
      .patch(`/api/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ platformRole: 'User' })
    expect(demote.status).toBe(400)

    const deactivate = await request(app)
      .patch(`/api/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
    expect(deactivate.status).toBe(400)
  })
})
