import { pool } from '../config/database'

export interface AuditLogInput {
  userId?: number | null
  action: string
  entityType?: string | null
  entityId?: string | null
  details?: Record<string, unknown>
}

export interface AuditLogRecord {
  id: number
  userId: number | null
  userEmail: string | null
  action: string
  entityType: string | null
  entityId: string | null
  details: Record<string, unknown>
  createdAt: string
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  await pool.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [
      input.userId ?? null,
      input.action,
      input.entityType ?? null,
      input.entityId ?? null,
      JSON.stringify(input.details ?? {}),
    ],
  )
}

export async function listAuditLogs(
  limit = 100,
  offset = 0,
): Promise<AuditLogRecord[]> {
  const safeLimit = Math.min(Math.max(limit, 1), 200)
  const safeOffset = Math.max(offset, 0)

  const res = await pool.query(
    `SELECT a.id, a.user_id, u.email AS user_email, a.action, a.entity_type, a.entity_id, a.details, a.created_at
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT $1 OFFSET $2`,
    [safeLimit, safeOffset],
  )

  return res.rows.map((row) => ({
    id: Number(row.id),
    userId: row.user_id !== null ? Number(row.user_id) : null,
    userEmail: (row.user_email as string | null) ?? null,
    action: row.action as string,
    entityType: (row.entity_type as string | null) ?? null,
    entityId: (row.entity_id as string | null) ?? null,
    details: (row.details as Record<string, unknown>) ?? {},
    createdAt: new Date(row.created_at).toISOString(),
  }))
}
