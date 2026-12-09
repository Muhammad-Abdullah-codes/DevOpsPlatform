import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../app'

describe('GET /api/health', () => {
  it('returns 200 with status success', async () => {
    const res = await request(app).get('/api/health')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      status: 'success',
      message: 'DevOps Platform API is running',
    })
  })
})
