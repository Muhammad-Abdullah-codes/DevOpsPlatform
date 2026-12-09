import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../src/app.js'

describe('Node template endpoints', () => {
  it('GET /health returns 200 ok', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
  })

  it('GET /api/info returns 200 with service metadata', async () => {
    const res = await request(app).get('/api/info')
    expect(res.status).toBe(200)
    expect(res.body.runtime).toBe('node')
  })
})
