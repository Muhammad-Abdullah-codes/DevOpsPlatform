import bcrypt from 'bcrypt'
import { describe, expect, it } from 'vitest'
import { pool } from '../config/database'
import { seedAdmin } from './seedAdmin'

describe('seedAdmin', () => {
  it('rejects missing or short passwords', async () => {
    await expect(
      seedAdmin({ email: 'test-admin@example.com', password: 'short' }),
    ).rejects.toThrow(/at least 12 characters/)
  })

  it('creates one Admin with a bcrypt hash and is idempotent on re-run', async () => {
    const testEmail = 'admin@devops-platform.local'
    const testPassword = 'TestAdminPassword!2026'

    const existingAdmins = await pool.query(
      "SELECT id, email, password_hash FROM users WHERE platform_role = 'Admin'",
    )

    if (existingAdmins.rows.length === 0) {
      const first = await seedAdmin({
        name: 'Platform Administrator',
        email: testEmail,
        password: testPassword,
      })
      expect(first.created).toBe(true)

      const row = await pool.query(
        'SELECT email, password_hash, platform_role, is_active FROM users WHERE email = $1',
        [testEmail],
      )
      expect(row.rows).toHaveLength(1)
      expect(row.rows[0].platform_role).toBe('Admin')
      expect(row.rows[0].is_active).toBe(true)
      expect(row.rows[0].password_hash).toMatch(/^\$2[aby]\$/)
      expect(await bcrypt.compare(testPassword, row.rows[0].password_hash)).toBe(
        true,
      )
    }

    const countBeforeRes = await pool.query(
      "SELECT COUNT(*)::int AS count FROM users WHERE platform_role = 'Admin'",
    )
    const countBefore = countBeforeRes.rows[0].count

    const second = await seedAdmin({
      name: 'Duplicate Admin',
      email: 'another-admin@devops-platform.local',
      password: 'AnotherStrongPassword!2026',
    })
    expect(second.created).toBe(false)

    const countAfterRes = await pool.query(
      "SELECT COUNT(*)::int AS count FROM users WHERE platform_role = 'Admin'",
    )
    expect(countAfterRes.rows[0].count).toBe(countBefore)
  })
})
