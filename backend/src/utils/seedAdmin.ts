import 'dotenv/config'
import bcrypt from 'bcrypt'
import { pool } from '../config/database'

const BCRYPT_ROUNDS = 12

export interface SeedAdminInput {
  name?: string
  email: string
  password: string
}

export interface SeedAdminResult {
  created: boolean
  email: string
}

export async function seedAdmin(input: SeedAdminInput): Promise<SeedAdminResult> {
  const name = (input.name || 'Platform Administrator').trim()
  const email = input.email.trim().toLowerCase()
  const password = input.password

  if (!email || !email.includes('@')) {
    throw new Error('ADMIN_EMAIL must be a valid email address')
  }
  if (!password || password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters long')
  }

  const existing = await pool.query(
    "SELECT id, email FROM users WHERE platform_role = 'Admin' OR email = $1 LIMIT 1",
    [email],
  )

  if (existing.rows.length > 0) {
    return { created: false, email: existing.rows[0].email }
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  await pool.query(
    `INSERT INTO users (name, email, password_hash, platform_role, is_active)
     VALUES ($1, $2, $3, 'Admin', TRUE)`,
    [name, email, passwordHash],
  )

  return { created: true, email }
}

async function runCli(): Promise<void> {
  const email = process.env.ADMIN_EMAIL || ''
  const password = process.env.ADMIN_PASSWORD || ''
  const name = process.env.ADMIN_NAME

  try {
    const result = await seedAdmin({ name, email, password })
    if (result.created) {
      console.log(`Seeded initial Admin user: ${result.email}`)
    } else {
      console.log(`Admin user already exists (${result.email}); skipping seed.`)
    }
  } finally {
    await pool.end()
  }
}

if (require.main === module) {
  runCli().catch((err: Error) => {
    console.error(`Admin seed failed: ${err.message}`)
    process.exit(1)
  })
}
