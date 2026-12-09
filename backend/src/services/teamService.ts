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

export interface TeamMemberRecord {
  userId: number
  name: string
  email: string
  role: 'Team Lead' | 'Developer'
  joinedAt: string
}

export async function listTeamMembers(
  teamId: number,
): Promise<TeamMemberRecord[]> {
  const teamCheck = await pool.query('SELECT id FROM teams WHERE id = $1', [
    teamId,
  ])
  if (teamCheck.rows.length === 0) {
    throw new AppError(404, 'Not found')
  }

  const res = await pool.query(
    `SELECT tm.user_id, u.name, u.email, tm.membership_role, tm.created_at
     FROM team_members tm
     JOIN users u ON u.id = tm.user_id
     WHERE tm.team_id = $1
     ORDER BY CASE WHEN tm.membership_role = 'Team Lead' THEN 0 ELSE 1 END, u.name ASC`,
    [teamId],
  )

  return res.rows.map((r) => ({
    userId: Number(r.user_id),
    name: r.name as string,
    email: r.email as string,
    role: r.membership_role as 'Team Lead' | 'Developer',
    joinedAt: new Date(r.created_at).toISOString(),
  }))
}

export async function addTeamMember(
  actor: { id: number; platformRole: 'Admin' | 'User' },
  teamId: number,
  input: { userId: number; role: 'Team Lead' | 'Developer' },
): Promise<TeamMemberRecord> {
  const isAdmin = actor.platformRole === 'Admin'

  if (!isAdmin) {
    if (input.role === 'Team Lead') {
      throw new AppError(403, 'Forbidden')
    }
    if (input.userId === actor.id) {
      throw new AppError(403, 'Forbidden')
    }
  }

  const teamCheck = await pool.query('SELECT id FROM teams WHERE id = $1', [
    teamId,
  ])
  if (teamCheck.rows.length === 0) {
    throw new AppError(404, 'Not found')
  }

  const userRes = await pool.query(
    'SELECT id, name, email, is_active FROM users WHERE id = $1',
    [input.userId],
  )
  if (userRes.rows.length === 0 || !userRes.rows[0].is_active) {
    throw new AppError(404, 'User not found')
  }

  const dup = await pool.query(
    'SELECT id FROM team_members WHERE team_id = $1 AND user_id = $2',
    [teamId, input.userId],
  )
  if (dup.rows.length > 0) {
    throw new AppError(409, 'User is already a member of this team')
  }

  const res = await pool.query(
    `INSERT INTO team_members (team_id, user_id, membership_role)
     VALUES ($1, $2, $3)
     RETURNING created_at`,
    [teamId, input.userId, input.role],
  )

  await recordAuditLog({
    userId: actor.id,
    action: 'member_added',
    entityType: 'team_member',
    entityId: `${teamId}:${input.userId}`,
    details: { teamId, targetUserId: input.userId, role: input.role },
  })

  return {
    userId: input.userId,
    name: userRes.rows[0].name as string,
    email: userRes.rows[0].email as string,
    role: input.role,
    joinedAt: new Date(res.rows[0].created_at).toISOString(),
  }
}

export async function updateTeamMemberRole(
  actorId: number,
  teamId: number,
  targetUserId: number,
  role: 'Team Lead' | 'Developer',
): Promise<TeamMemberRecord> {
  const res = await pool.query(
    `UPDATE team_members
     SET membership_role = $1
     WHERE team_id = $2 AND user_id = $3
     RETURNING created_at`,
    [role, teamId, targetUserId],
  )
  if (res.rows.length === 0) {
    throw new AppError(404, 'Not found')
  }

  const userRes = await pool.query(
    'SELECT name, email FROM users WHERE id = $1',
    [targetUserId],
  )

  await recordAuditLog({
    userId: actorId,
    action: 'member_role_updated',
    entityType: 'team_member',
    entityId: `${teamId}:${targetUserId}`,
    details: { teamId, targetUserId, role },
  })

  return {
    userId: targetUserId,
    name: userRes.rows[0].name as string,
    email: userRes.rows[0].email as string,
    role,
    joinedAt: new Date(res.rows[0].created_at).toISOString(),
  }
}

export async function removeTeamMember(
  actor: { id: number; platformRole: 'Admin' | 'User' },
  teamId: number,
  targetUserId: number,
): Promise<void> {
  const isAdmin = actor.platformRole === 'Admin'

  if (!isAdmin && targetUserId === actor.id) {
    throw new AppError(403, 'Forbidden')
  }

  const existing = await pool.query(
    'SELECT id, membership_role FROM team_members WHERE team_id = $1 AND user_id = $2',
    [teamId, targetUserId],
  )
  if (existing.rows.length === 0) {
    throw new AppError(404, 'Not found')
  }

  if (!isAdmin && existing.rows[0].membership_role === 'Team Lead') {
    throw new AppError(403, 'Forbidden')
  }

  await pool.query(
    'DELETE FROM team_members WHERE team_id = $1 AND user_id = $2',
    [teamId, targetUserId],
  )

  await recordAuditLog({
    userId: actor.id,
    action: 'member_removed',
    entityType: 'team_member',
    entityId: `${teamId}:${targetUserId}`,
    details: { teamId, targetUserId },
  })
}
