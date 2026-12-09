import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import app from '../app'
import * as db from '../config/database'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('GET /api/health', () => {
  it('returns 200 with status success and database connected', async () => {
    const res = await request(app).get('/api/health')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      status: 'success',
      message: 'DevOps Platform API is running',
      database: 'connected',
    })
  })

  it('returns 503 without crashing when database is unavailable', async () => {
    vi.spyOn(db, 'checkDatabaseHealth').mockResolvedValueOnce(false)

    const res = await request(app).get('/api/health')

    expect(res.status).toBe(503)
    expect(res.body).toEqual({
      status: 'error',
      message: 'Database unavailable',
      database: 'disconnected',
    })
  })
})
