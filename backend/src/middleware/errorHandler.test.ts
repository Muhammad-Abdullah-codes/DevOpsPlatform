import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../app'
import { AppError } from '../utils/AppError'
import { errorHandler } from './errorHandler'
import { notFoundHandler } from './notFoundHandler'

describe('404 handler, error handler and rate limiting', () => {
  it('returns 404 JSON error for an unknown route', async () => {
    const res = await request(app).get('/api/unknown-route')

    expect(res.status).toBe(404)
    expect(res.body).toEqual({
      status: 'error',
      message: 'Not found',
    })
  })

  it('returns 500 JSON error without a stack trace for unexpected thrown errors', async () => {
    const testApp = express()
    testApp.get('/boom', () => {
      throw new Error('sensitive internal failure')
    })
    testApp.use(notFoundHandler)
    testApp.use(errorHandler)

    const res = await request(testApp).get('/boom')

    expect(res.status).toBe(500)
    expect(res.body).toEqual({
      status: 'error',
      message: 'Internal server error',
    })
    expect(res.body.stack).toBeUndefined()
    expect(JSON.stringify(res.body)).not.toContain('sensitive internal failure')
  })

  it('returns AppError status code and message without stack trace', async () => {
    const testApp = express()
    testApp.get('/conflict', () => {
      throw new AppError(409, 'Resource already exists')
    })
    testApp.use(errorHandler)

    const res = await request(testApp).get('/conflict')

    expect(res.status).toBe(409)
    expect(res.body).toEqual({
      status: 'error',
      message: 'Resource already exists',
    })
  })

  it('applies rate limiting headers on /api routes', async () => {
    const res = await request(app).get('/api/health')

    expect(res.status).toBe(200)
    expect(res.headers['ratelimit']).toBeDefined()
  })
})
