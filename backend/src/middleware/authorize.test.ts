import bcrypt from 'bcrypt'
import express from 'express'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../config/database'
import { signAccessToken } from '../utils/jwt'
import { authenticate } from './authenticate'
import { requireAdmin, requireTeamRole } from './authorize'
import { errorHandler } from './errorHandler'

const suffix = Date.now()
let adminId: number
let alphaLeadId: number
let alphaDevId: number
let outsiderId: number
let teamAlphaId: number
let teamBetaId: number

let adminToken: string
let alphaLeadToken: string
let alphaDevToken: string
let outsiderToken: string

function buildTestApp() {
  const testApp = express()
  testApp.use(express.json())

  testApp.get('/admin-only', authenticate, requireAdmin, (_req, res) => {
    res.status(200).json({ status: 'success' })
  })

  testApp.get(
    '/teams/:teamId/member-op',
    authenticate,
    requireTeamRole((req) => Number(req.params.teamId)),
    (_req, res) => {
      res.status(200).json({ status: 'success' })
    },
  )

  testApp.post(
    '/teams/:teamId/lead-op',
    authenticate,
    requireTeamRole((req) => Number(req.params.teamId), ['Team Lead']),
    (_req, res) => {
      res.status(200).json({ status: 'success' })
    },
  )

  testApp.use(errorHandler)
  return testApp
}

beforeAll(async () => {
  const hash = await bcrypt.hash('TestPassword!2026', 10)

  const createUser = async (name: string, email: string, role: 'Admin' | 'User') => {
    const r = await pool.query(
      `INSERT INTO users (name, email, password_hash, platform_role, is_active)
       VALUES ($1, $2, $3, $4, TRUE) RETURNING id, token_version`,
      [name, email, hash, role],
    )
    return { id: Number(r.rows[0].id), tv: Number(r.rows[0].token_version) }
  }

  const admin = await createUser('Authz Admin', `authz-admin-${suffix}@test.local`, 'Admin')
  const lead = await createUser('Alpha Lead', `authz-lead-${suffix}@test.local`, 'User')
  const dev = await createUser('Alpha Dev', `authz-dev-${suffix}@test.local`, 'User')
  const outsider = await createUser('Outsider', `authz-out-${suffix}@test.local`, 'User')

  adminId = admin.id
  alphaLeadId = lead.id
  alphaDevId = dev.id
  outsiderId = outsider.id

  adminToken = signAccessToken(admin.id, admin.tv)
  alphaLeadToken = signAccessToken(lead.id, lead.tv)
  alphaDevToken = signAccessToken(dev.id, dev.tv)
  outsiderToken = signAccessToken(outsider.id, outsider.tv)

  const t1 = await pool.query(
    'INSERT INTO teams (name, description) VALUES ($1, $2) RETURNING id',
    [`Authz Alpha ${suffix}`, 'Alpha test team'],
  )
  const t2 = await pool.query(
    'INSERT INTO teams (name, description) VALUES ($1, $2) RETURNING id',
    [`Authz Beta ${suffix}`, 'Beta test team'],
  )
  teamAlphaId = Number(t1.rows[0].id)
  teamBetaId = Number(t2.rows[0].id)

  await pool.query(
    `INSERT INTO team_members (team_id, user_id, membership_role)
     VALUES ($1, $2, 'Team Lead'), ($1, $3, 'Developer'), ($4, $2, 'Developer')`,
    [teamAlphaId, alphaLeadId, alphaDevId, teamBetaId],
  )
})

afterAll(async () => {
  await pool.query('DELETE FROM teams WHERE id = ANY($1::bigint[])', [
    [teamAlphaId, teamBetaId],
  ])
  await pool.query('DELETE FROM users WHERE id = ANY($1::bigint[])', [
    [adminId, alphaLeadId, alphaDevId, outsiderId],
  ])
})

describe('Authorisation middleware (ADR 0007)', () => {
  const testApp = buildTestApp()

  it('denies a non-Admin on an Admin-only route (403) and allows Admin (200)', async () => {
    const denied = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${alphaLeadToken}`)
    expect(denied.status).toBe(403)

    const allowed = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(allowed.status).toBe(200)
  })

  it('denies a non-member of the owning team (403)', async () => {
    const res = await request(testApp)
      .get(`/teams/${teamAlphaId}/member-op`)
      .set('Authorization', `Bearer ${outsiderToken}`)
    expect(res.status).toBe(403)
  })

  it('denies a Developer on a Team-Lead-only operation (403) and allows Team Lead (200)', async () => {
    const devRes = await request(testApp)
      .post(`/teams/${teamAlphaId}/lead-op`)
      .set('Authorization', `Bearer ${alphaDevToken}`)
    expect(devRes.status).toBe(403)

    const leadRes = await request(testApp)
      .post(`/teams/${teamAlphaId}/lead-op`)
      .set('Authorization', `Bearer ${alphaLeadToken}`)
    expect(leadRes.status).toBe(200)
  })

  it('does not allow a Team Lead role held in Alpha to authorise a Lead op in Beta (403)', async () => {
    // alphaLeadId is Team Lead of Alpha and Developer of Beta
    const betaLeadRes = await request(testApp)
      .post(`/teams/${teamBetaId}/lead-op`)
      .set('Authorization', `Bearer ${alphaLeadToken}`)
    expect(betaLeadRes.status).toBe(403)

    const betaMemberRes = await request(testApp)
      .get(`/teams/${teamBetaId}/member-op`)
      .set('Authorization', `Bearer ${alphaLeadToken}`)
    expect(betaMemberRes.status).toBe(200)
  })

  it('immediately returns 403 on the next request with the same JWT after DB membership removal', async () => {
    const before = await request(testApp)
      .get(`/teams/${teamAlphaId}/member-op`)
      .set('Authorization', `Bearer ${alphaDevToken}`)
    expect(before.status).toBe(200)

    await pool.query(
      'DELETE FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamAlphaId, alphaDevId],
    )

    try {
      const after = await request(testApp)
        .get(`/teams/${teamAlphaId}/member-op`)
        .set('Authorization', `Bearer ${alphaDevToken}`)
      expect(after.status).toBe(403)
    } finally {
      await pool.query(
        `INSERT INTO team_members (team_id, user_id, membership_role)
         VALUES ($1, $2, 'Developer') ON CONFLICT DO NOTHING`,
        [teamAlphaId, alphaDevId],
      )
    }
  })

  it('allows Admin on team-scoped operations without team membership', async () => {
    const res = await request(testApp)
      .post(`/teams/${teamBetaId}/lead-op`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(200)
  })
})
