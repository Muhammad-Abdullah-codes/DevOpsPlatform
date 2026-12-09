import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../app'
import { pool } from '../config/database'
import { signAccessToken } from '../utils/jwt'

const suffix = Date.now()
let adminId: number
let alphaLeadId: number
let alphaLead2Id: number
let alphaDevId: number
let extraDevId: number
let betaLeadId: number
let teamAlphaId: number
let teamBetaId: number

let adminToken: string
let alphaLeadToken: string
let alphaDevToken: string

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

  const a = await mkUser('TM Admin', `tm-admin-${suffix}@test.local`, 'Admin')
  const al = await mkUser('TM Alpha Lead', `tm-alead-${suffix}@test.local`, 'User')
  const al2 = await mkUser('TM Alpha Lead 2', `tm-alead2-${suffix}@test.local`, 'User')
  const ad = await mkUser('TM Alpha Dev', `tm-adev-${suffix}@test.local`, 'User')
  const ed = await mkUser('TM Extra Dev', `tm-edev-${suffix}@test.local`, 'User')
  const bl = await mkUser('TM Beta Lead', `tm-blead-${suffix}@test.local`, 'User')

  adminId = a.id
  alphaLeadId = al.id
  alphaLead2Id = al2.id
  alphaDevId = ad.id
  extraDevId = ed.id
  betaLeadId = bl.id

  adminToken = signAccessToken(a.id, a.tv)
  alphaLeadToken = signAccessToken(al.id, al.tv)
  alphaDevToken = signAccessToken(ad.id, ad.tv)

  const t1 = await pool.query(
    'INSERT INTO teams (name, description) VALUES ($1, $2) RETURNING id',
    [`TM Alpha ${suffix}`, 'Alpha'],
  )
  const t2 = await pool.query(
    'INSERT INTO teams (name, description) VALUES ($1, $2) RETURNING id',
    [`TM Beta ${suffix}`, 'Beta'],
  )
  teamAlphaId = Number(t1.rows[0].id)
  teamBetaId = Number(t2.rows[0].id)
})

afterAll(async () => {
  await pool.query('DELETE FROM teams WHERE id = ANY($1::bigint[])', [
    [teamAlphaId, teamBetaId],
  ])
  await pool.query(
    'UPDATE users SET is_active = FALSE WHERE id = ANY($1::bigint[])',
    [[adminId, alphaLeadId, alphaLead2Id, alphaDevId, extraDevId, betaLeadId]],
  )
})

describe('Team members API (/api/teams/:teamId/members)', () => {
  it('returns 401 without a token', async () => {
    expect((await request(app).get(`/api/teams/${teamAlphaId}/members`)).status).toBe(401)
    expect((await request(app).post(`/api/teams/${teamAlphaId}/members`).send({})).status).toBe(401)
  })

  it('enforces ADR 0007 membership rules for Admin, Team Lead, and Developer (TC-06 rehearsal)', async () => {
    // Admin adds Team Lead and Developer to Alpha, and Beta Lead to Beta
    const addLead = await request(app)
      .post(`/api/teams/${teamAlphaId}/members`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ userId: alphaLeadId, role: 'Team Lead' })
    expect(addLead.status).toBe(201)
    expect(addLead.body.data.role).toBe('Team Lead')

    const addLead2 = await request(app)
      .post(`/api/teams/${teamAlphaId}/members`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ userId: alphaLead2Id, role: 'Team Lead' })
    expect(addLead2.status).toBe(201)

    const addDev = await request(app)
      .post(`/api/teams/${teamAlphaId}/members`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ userId: alphaDevId, role: 'Developer' })
    expect(addDev.status).toBe(201)

    // Duplicate member -> 409
    const dup = await request(app)
      .post(`/api/teams/${teamAlphaId}/members`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ userId: alphaDevId, role: 'Developer' })
    expect(dup.status).toBe(409)

    // Admin adds Beta Lead to Beta
    expect(
      (
        await request(app)
          .post(`/api/teams/${teamBetaId}/members`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ userId: betaLeadId, role: 'Team Lead' })
      ).status,
    ).toBe(201)

    // Admin changes a member's role
    const patchRole = await request(app)
      .patch(`/api/teams/${teamAlphaId}/members/${alphaDevId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'Team Lead' })
    expect(patchRole.status).toBe(200)
    expect(patchRole.body.data.role).toBe('Team Lead')

    // Revert back to Developer
    await request(app)
      .patch(`/api/teams/${teamAlphaId}/members/${alphaDevId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'Developer' })

    // Alpha Team Lead adds extraDev as Developer -> 201
    const leadAddDev = await request(app)
      .post(`/api/teams/${teamAlphaId}/members`)
      .set('Authorization', `Bearer ${alphaLeadToken}`)
      .send({ userId: extraDevId, role: 'Developer' })
    expect(leadAddDev.status).toBe(201)

    // Alpha Team Lead removes extraDev (Developer) -> 204
    const leadRemoveDev = await request(app)
      .delete(`/api/teams/${teamAlphaId}/members/${extraDevId}`)
      .set('Authorization', `Bearer ${alphaLeadToken}`)
    expect(leadRemoveDev.status).toBe(204)

    // Alpha Team Lead adding with role Team Lead -> 403
    expect(
      (
        await request(app)
          .post(`/api/teams/${teamAlphaId}/members`)
          .set('Authorization', `Bearer ${alphaLeadToken}`)
          .send({ userId: extraDevId, role: 'Team Lead' })
      ).status,
    ).toBe(403)

    // Alpha Team Lead changing own membership via PATCH -> 403 (Admin only)
    expect(
      (
        await request(app)
          .patch(`/api/teams/${teamAlphaId}/members/${alphaLeadId}`)
          .set('Authorization', `Bearer ${alphaLeadToken}`)
          .send({ role: 'Developer' })
      ).status,
    ).toBe(403)

    // Alpha Team Lead removing own membership -> 403
    expect(
      (
        await request(app)
          .delete(`/api/teams/${teamAlphaId}/members/${alphaLeadId}`)
          .set('Authorization', `Bearer ${alphaLeadToken}`)
      ).status,
    ).toBe(403)

    // Alpha Team Lead removing another Team Lead -> 403
    expect(
      (
        await request(app)
          .delete(`/api/teams/${teamAlphaId}/members/${alphaLead2Id}`)
          .set('Authorization', `Bearer ${alphaLeadToken}`)
      ).status,
    ).toBe(403)

    // Alpha Team Lead on Beta operations -> 403 (TC-06)
    expect(
      (
        await request(app)
          .get(`/api/teams/${teamBetaId}/members`)
          .set('Authorization', `Bearer ${alphaLeadToken}`)
      ).status,
    ).toBe(403)
    expect(
      (
        await request(app)
          .post(`/api/teams/${teamBetaId}/members`)
          .set('Authorization', `Bearer ${alphaLeadToken}`)
          .send({ userId: extraDevId, role: 'Developer' })
      ).status,
    ).toBe(403)

    // Developer adding members -> 403
    expect(
      (
        await request(app)
          .post(`/api/teams/${teamAlphaId}/members`)
          .set('Authorization', `Bearer ${alphaDevToken}`)
          .send({ userId: extraDevId, role: 'Developer' })
      ).status,
    ).toBe(403)
  })
})
