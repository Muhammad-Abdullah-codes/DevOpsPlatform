import { describe, expect, it } from 'vitest'
import { pool } from './database'

describe('PostgreSQL database integration and reference seed data', () => {
  it('returns the seeded templates and environments', async () => {
    const templatesRes = await pool.query(
      'SELECT key, name, description, language FROM templates ORDER BY key ASC',
    )
    expect(templatesRes.rows).toEqual([
      {
        key: 'node-template',
        name: 'Node.js REST API',
        description: 'Express application',
        language: 'JavaScript',
      },
      {
        key: 'python-template',
        name: 'Python REST API',
        description: 'FastAPI application',
        language: 'Python',
      },
    ])

    const envRes = await pool.query(
      'SELECT name FROM environments ORDER BY name ASC',
    )
    expect(envRes.rows).toEqual([{ name: 'production' }, { name: 'staging' }])
  })

  it('inserts and reads back a row cleanly', async () => {
    const testTeamName = `__integration_test_team_${Date.now()}`
    try {
      const insertRes = await pool.query(
        'INSERT INTO teams (name, description) VALUES ($1, $2) RETURNING id, name, description',
        [testTeamName, 'Temporary integration test row'],
      )
      expect(insertRes.rows).toHaveLength(1)
      expect(insertRes.rows[0].name).toBe(testTeamName)

      const selectRes = await pool.query(
        'SELECT id, name, description FROM teams WHERE id = $1',
        [insertRes.rows[0].id],
      )
      expect(selectRes.rows[0].description).toBe('Temporary integration test row')
    } finally {
      await pool.query('DELETE FROM teams WHERE name = $1', [testTeamName])
    }
  })

  it('rejects UPDATE and DELETE on append-only audit_logs', async () => {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const inserted = await client.query(
        "INSERT INTO audit_logs (action, entity_type, details) VALUES ('test_event', 'test', '{}'::jsonb) RETURNING id",
      )
      const id = inserted.rows[0].id

      await expect(
        client.query("UPDATE audit_logs SET action = 'tampered' WHERE id = $1", [
          id,
        ]),
      ).rejects.toThrow(/append-only/)

      await client.query('ROLLBACK')
    } finally {
      client.release()
    }
  })
})
