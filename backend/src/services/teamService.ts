import { pool } from '../config/database'
import { AppError } from '../utils/AppError'
import { recordAuditLog } from './auditService'

export interface TeamRecord {
  id: number
  name: string
  description: string
  memberCount: number
  myRole?: 'Team Lead' | 'Developer' | null
  createdAt: string
}

export async function listTeamsForUser(
  userId: number,
  isAdmin: boolean,
): Promise<TeamRecord[]> {
  if (isAdmin) {
    const res = await pool.query(
      `SELECT t.id, t.name, t.description, t.created_at,
              COUNT(tm.id)::int AS member_count
       FROM teams t
       LEFT JOIN team_members tm ON tm.team_id = t.id
       GROUP BY t.id
       ORDER BY t.name ASC`,
    )
    return res.rows.map((r) => ({
      id: Number(r.id),
      name: r.name as string,
      description: r.description as string,
      memberCount: Number(r.member_count),
      createdAt: new Date(r.created_at).toISOString(),
    }))
  }

  const res = await pool.query(
    `SELECT t.id, t.name, t.description, t.created_at,
            my.membership_role AS my_role,
            (SELECT COUNT(*)::int FROM team_members tm2 WHERE tm2.team_id = t.id) AS member_count
     FROM teams t
     JOIN team_members my ON my.team_id = t.id AND my.user_id = $1
     ORDER BY t.name ASC`,
    [userId],
  )
  return res.rows.map((r) => ({
    id: Number(r.id),
    name: r.name as string,
    description: r.description as string,
    memberCount: Number(r.member_count),
    myRole: r.my_role as 'Team Lead' | 'Developer',
    createdAt: new Date(r.created_at).toISOString(),
  }))
}

export async function getTeamById(teamId: number): Promise<TeamRecord> {
  const res = await pool.query(
    `SELECT t.id, t.name, t.description, t.created_at,
            COUNT(tm.id)::int AS member_count
     FROM teams t
     LEFT JOIN team_members tm ON tm.team_id = t.id
     WHERE t.id = $1
     GROUP BY t.id`,
    [teamId],
  )
  if (res.rows.length === 0) {
    throw new AppError(404, 'Not found')
  }
  const r = res.rows[0]
  return {
    id: Number(r.id),
    name: r.name as string,
    description: r.description as string,
    memberCount: Number(r.member_count),
    createdAt: new Date(r.created_at).toISOString(),
  }
}

export async function createTeam(
  actorId: number,
  input: { name: string; description?: string },
): Promise<TeamRecord> {
  const name = input.name.trim()
  const description = (input.description ?? '').trim()

  const dup = await pool.query('SELECT id FROM teams WHERE name = $1', [name])
  if (dup.rows.length > 0) {
    throw new AppError(409, 'A team with this name already exists')
  }

  const res = await pool.query(
    `INSERT INTO teams (name, description)
     VALUES ($1, $2)
     RETURNING id, name, description, created_at`,
    [name, description],
  )
  const r = res.rows[0]
  const teamId = Number(r.id)

  await recordAuditLog({
    userId: actorId,
    action: 'team_created',
    entityType: 'team',
    entityId: String(teamId),
    details: { name },
  })

  return {
    id: teamId,
    name: r.name as string,
    description: r.description as string,
    memberCount: 0,
    createdAt: new Date(r.created_at).toISOString(),
  }
}

export async function updateTeam(
  actorId: number,
  teamId: number,
  patch: { name?: string; description?: string },
): Promise<TeamRecord> {
  const curRes = await pool.query(
    'SELECT id, name, description FROM teams WHERE id = $1',
    [teamId],
  )
  if (curRes.rows.length === 0) {
    throw new AppError(404, 'Not found')
  }

  const cur = curRes.rows[0]
  const nextName = patch.name !== undefined ? patch.name.trim() : (cur.name as string)
  const nextDesc =
    patch.description !== undefined
      ? patch.description.trim()
      : (cur.description as string)

  if (nextName !== cur.name) {
    const dup = await pool.query(
      'SELECT id FROM teams WHERE name = $1 AND id <> $2',
      [nextName, teamId],
    )
    if (dup.rows.length > 0) {
      throw new AppError(409, 'A team with this name already exists')
    }
  }

  await pool.query(
    'UPDATE teams SET name = $1, description = $2 WHERE id = $3',
    [nextName, nextDesc, teamId],
  )

  await recordAuditLog({
    userId: actorId,
    action: 'team_updated',
    entityType: 'team',
    entityId: String(teamId),
    details: { name: nextName },
  })

  return getTeamById(teamId)
}
