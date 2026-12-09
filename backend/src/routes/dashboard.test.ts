import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../app'
import { pool } from '../config/database'
import { signAccessToken } from '../utils/jwt'

const suffix = Date.now()
let adminId: number
let alphaDevId: number
let betaDevId: number
let teamAlphaId: number
let teamBetaId: number
let projectAlphaId: number

let adminToken: string
let alphaDevToken: string
let betaDevToken: string

beforeAll(async () => {
  const hash = await bcrypt.hash('TestPassword!2026', 10)
  const mkUser = async (name: string, email: string, role: 'Admin' | 'User') => {
    const r = await pool.query(
      `INSERT INTO users (name, email, password_hash, platform_role, is_active)
       VALUES ($1, $2, $3, $4, TRUE) RETURNING id, token_version`,
      [name, email, hash, role],
    )
    return { id: Number(r.rows[0].id), tv: Number(r.rows[0].token_version) }
  }

  const a = await mkUser('Dash Admin', `dash-admin-${suffix}@test.local`, 'Admin')
  const ad = await mkUser('Dash Alpha Dev', `dash-adev-${suffix}@test.local`, 'User')
  const bd = await mkUser('Dash Beta Dev', `dash-bdev-${suffix}@test.local`, 'User')
  adminId = a.id
  alphaDevId = ad.id
  betaDevId = bd.id

  adminToken = signAccessToken(a.id, a.tv)
  alphaDevToken = signAccessToken(ad.id, ad.tv)
  betaDevToken = signAccessToken(bd.id, bd.tv)

  const t1 = await pool.query(
    'INSERT INTO teams (name, description) VALUES ($1, $2) RETURNING id',
    [`Dash Alpha ${suffix}`, 'Alpha'],
  )
  const t2 = await pool.query(
    'INSERT INTO teams (name, description) VALUES ($1, $2) RETURNING id',
    [`Dash Beta ${suffix}`, 'Beta'],
  )
  teamAlphaId = Number(t1.rows[0].id)
  teamBetaId = Number(t2.rows[0].id)

  await pool.query(
    `INSERT INTO team_members (team_id, user_id, membership_role)
     VALUES ($1, $2, 'Developer'), ($3, $4, 'Developer')`,
    [teamAlphaId, alphaDevId, teamBetaId, betaDevId],
  )

  const tpl = await pool.query(
    "SELECT id FROM templates WHERE key = 'node-template'",
  )
  const proj = await pool.query(
    `INSERT INTO projects (name, description, team_id, template_id, created_by)
     VALUES ($1, 'Alpha project', $2, $3, $4) RETURNING id`,
    [`dash-alpha-proj-${suffix}`, teamAlphaId, tpl.rows[0].id, alphaDevId],
  )
  projectAlphaId = Number(proj.rows[0].id)
})

afterAll(async () => {
  await pool.query('DELETE FROM projects WHERE id = $1', [projectAlphaId])
  await pool.query('DELETE FROM teams WHERE id = ANY($1::bigint[])', [
    [teamAlphaId, teamBetaId],
  ])
  await pool.query(
    'UPDATE users SET is_active = FALSE WHERE id = ANY($1::bigint[])',
    [[adminId, alphaDevId, betaDevId]],
  )
})

describe('GET /api/dashboard/summary', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/dashboard/summary')
    expect(res.status).toBe(401)
  })

  it('scopes counts to caller teams for non-Admins and returns global totals for Admin', async () => {
    const alphaRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${alphaDevToken}`)
    expect(alphaRes.status).toBe(200)
    expect(alphaRes.body.data.totalTeams).toBe(1)
    expect(alphaRes.body.data.totalProjects).toBe(1)
    expect(alphaRes.body.data.totalDevelopers).toBe(1)

    const betaRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${betaDevToken}`)
    expect(betaRes.status).toBe(200)
    expect(betaRes.body.data.totalTeams).toBe(1)
    expect(betaRes.body.data.totalProjects).toBe(0)
    expect(betaRes.body.data.totalDevelopers).toBe(1)

    const adminRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(adminRes.status).toBe(200)
    expect(adminRes.body.data.totalTeams).toBeGreaterThanOrEqual(2)
    expect(adminRes.body.data.totalProjects).toBeGreaterThanOrEqual(1)
    expect(adminRes.body.data.totalDevelopers).toBeGreaterThanOrEqual(2)
  })
})
