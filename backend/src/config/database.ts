import 'dotenv/config'
import { Pool } from 'pg'

const rawConnectionString = process.env.DATABASE_URL
// Avoid Windows Node 22 + Docker Desktop IPv6 (::1) relay stall when DATABASE_URL uses localhost
const connectionString = rawConnectionString?.replace('@localhost:', '@127.0.0.1:')

export const pool = new Pool({
  connectionString,
  connectionTimeoutMillis: 3000,
})

pool.on('error', () => {
  // Prevent unhandled pool error events from crashing the process when DB stops
})

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await pool.query('SELECT 1')
    return true
  } catch {
    return false
  }
}
