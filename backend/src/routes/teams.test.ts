import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../app'
import { pool } from '../config/database'
import { signAccessToken } from '../utils/jwt'

const suffix = Date.now()
let adminId: number
let alphaUserId: number
let adminToken: string
let alphaUserToken: string
const createdTeamIds: number[] = []

beforeAll(async () => {
  const hash = await bcrypt.hash('TestPassword!2026', 10)
  const a = await pool.query(
    `INSERT INTO users (name, email, password_hash, platform_role, is_active)
     VALUES ($1, $2, $3, 'Admin', TRUE) RETURNING id, token_version`,
    ['Teams Admin', `teams-admin-${suffix}@test.local`, hash],
  )
  const u = await pool.query(
    `INSERT INTO users (name, email, password_hash, platform_role, is_active)
     VALUES ($1, $2, $3, 'User', TRUE) RETURNING id, token_version`,
    ['Teams Alpha User', `teams-alpha-${suffix}@test.local`, hash],
  )
  adminId = Number(a.rows[0].id)
  alphaUserId = Number(u.rows[0].id)
  adminToken = signAccessToken(adminId, Number(a.rows[0].token_version))
  alphaUserToken = signAccessToken(alphaUserId, Number(u.rows[0].token_version))
})

afterAll(async () => {
  if (createdTeamIds.length > 0) {
    await pool.query('DELETE FROM teams WHERE id = ANY($1::bigint[])', [
      createdTeamIds,
    ])
  }
  await pool.query(
    'UPDATE users SET is_active = FALSE WHERE id = ANY($1::bigint[])',
    [[adminId, alphaUserId]],
  )
})

describe('Teams API (/api/teams)', () => {
  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/teams')).status).toBe(401)
    expect((await request(app).post('/api/teams').send({ name: 'X' })).status).toBe(401)
  })

  it('allows Admin to create, update, and list all teams, and rejects non-Admin create/patch with 403', async () => {
    const alphaRes = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Alpha Team ${suffix}`, description: 'Alpha desc' })
    expect(alphaRes.status).toBe(201)
    const alphaTeamId = alphaRes.body.data.id
    createdTeamIds.push(alphaTeamId)

    const betaRes = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Beta Team ${suffix}`, description: 'Beta desc' })
    expect(betaRes.status).toBe(201)
    const betaTeamId = betaRes.body.data.id
    createdTeamIds.push(betaTeamId)

    // Duplicate team name -> 409
    const dupRes = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Alpha Team ${suffix}` })
    expect(dupRes.status).toBe(409)

    // Non-Admin create -> 403
    const nonAdminCreate = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${alphaUserToken}`)
      .send({ name: `Unauthorized ${suffix}` })
    expect(nonAdminCreate.status).toBe(403)

    // Non-Admin patch -> 403
    const nonAdminPatch = await request(app)
      .patch(`/api/teams/${alphaTeamId}`)
      .set('Authorization', `Bearer ${alphaUserToken}`)
      .send({ description: 'Nope' })
    expect(nonAdminPatch.status).toBe(403)

    // Admin patch -> 200
    const adminPatch = await request(app)
      .patch(`/api/teams/${alphaTeamId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Updated Alpha desc' })
    expect(adminPatch.status).toBe(200)
    expect(adminPatch.body.data.description).toBe('Updated Alpha desc')

    // Add alphaUserId to Alpha only
    await pool.query(
      `INSERT INTO team_members (team_id, user_id, membership_role)
       VALUES ($1, $2, 'Developer')`,
      [alphaTeamId, alphaUserId],
    )

    // Non-Admin GET /api/teams returns ONLY Alpha
    const userTeamsRes = await request(app)
      .get('/api/teams')
      .set('Authorization', `Bearer ${alphaUserToken}`)
    expect(userTeamsRes.status).toBe(200)
    const userTeamIds = userTeamsRes.body.data.map((t: { id: number }) => t.id)
    expect(userTeamIds).toEqual([alphaTeamId])

    // Member can GET Alpha, denied on Beta (403)
    expect(
      (
        await request(app)
          .get(`/api/teams/${alphaTeamId}`)
          .set('Authorization', `Bearer ${alphaUserToken}`)
      ).status,
    ).toBe(200)
    expect(
      (
        await request(app)
          .get(`/api/teams/${betaTeamId}`)
          .set('Authorization', `Bearer ${alphaUserToken}`)
      ).status,
    ).toBe(403)

    // Admin sees both teams
    const adminTeamsRes = await request(app)
      .get('/api/teams')
      .set('Authorization', `Bearer ${adminToken}`)
    const adminTeamIds = adminTeamsRes.body.data.map((t: { id: number }) => t.id)
    expect(adminTeamIds).toContain(alphaTeamId)
    expect(adminTeamIds).toContain(betaTeamId)
  })
})
