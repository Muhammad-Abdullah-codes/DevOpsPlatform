import { pool } from '../config/database'

export interface DashboardSummary {
  totalProjects: number
  totalTeams: number
  totalDevelopers: number
  activeDeployments: number
  failedDeployments: number
  recentActivities: Array<{
    id: number
    projectName: string
    teamName: string
    status: string
    createdAt: string
  }>
  deploymentStatus: Array<{
    id: number
    projectName: string
    environment: string
    status: string
    syncStatus: string
    deployedAt: string
  }>
}

export async function getDashboardSummary(
  userId: number,
  isAdmin: boolean,
): Promise<DashboardSummary> {
  if (isAdmin) {
    const [teamsRes, projectsRes, devsRes, depCountsRes, recentRes, depListRes] =
      await Promise.all([
        pool.query('SELECT COUNT(*)::int AS count FROM teams'),
        pool.query('SELECT COUNT(*)::int AS count FROM projects'),
        pool.query(
          "SELECT COUNT(*)::int AS count FROM team_members WHERE membership_role = 'Developer'",
        ),
        pool.query(
          `SELECT
             COUNT(*) FILTER (WHERE status IN ('Running', 'Healthy', 'Synced', 'Active'))::int AS active,
             COUNT(*) FILTER (WHERE status IN ('Failed', 'Degraded', 'Error'))::int AS failed
           FROM deployments`,
        ),
        pool.query(
          `SELECT pj.id, pj.requested_name AS project_name, t.name AS team_name, pj.status, pj.created_at
           FROM project_jobs pj
           JOIN teams t ON t.id = pj.team_id
           ORDER BY pj.created_at DESC
           LIMIT 5`,
        ),
        pool.query(
          `SELECT d.id, p.name AS project_name, e.name AS environment, d.status, d.sync_status, d.deployed_at
           FROM deployments d
           JOIN projects p ON p.id = d.project_id
           JOIN environments e ON e.id = d.environment_id
           ORDER BY d.deployed_at DESC
           LIMIT 5`,
        ),
      ])

    return {
      totalTeams: teamsRes.rows[0].count,
      totalProjects: projectsRes.rows[0].count,
      totalDevelopers: devsRes.rows[0].count,
      activeDeployments: depCountsRes.rows[0].active,
      failedDeployments: depCountsRes.rows[0].failed,
      recentActivities: recentRes.rows.map((r) => ({
        id: Number(r.id),
        projectName: r.project_name as string,
        teamName: r.team_name as string,
        status: r.status as string,
        createdAt: new Date(r.created_at).toISOString(),
      })),
      deploymentStatus: depListRes.rows.map((r) => ({
        id: Number(r.id),
        projectName: r.project_name as string,
        environment: r.environment as string,
        status: r.status as string,
        syncStatus: r.sync_status as string,
        deployedAt: new Date(r.deployed_at).toISOString(),
      })),
    }
  }

  const [teamsRes, projectsRes, devsRes, depCountsRes, recentRes, depListRes] =
    await Promise.all([
      pool.query(
        'SELECT COUNT(DISTINCT team_id)::int AS count FROM team_members WHERE user_id = $1',
        [userId],
      ),
      pool.query(
        `SELECT COUNT(*)::int AS count
         FROM projects p
         WHERE p.team_id IN (SELECT team_id FROM team_members WHERE user_id = $1)`,
        [userId],
      ),
      pool.query(
        `SELECT COUNT(*)::int AS count
         FROM team_members
         WHERE membership_role = 'Developer'
           AND team_id IN (SELECT team_id FROM team_members WHERE user_id = $1)`,
        [userId],
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE d.status IN ('Running', 'Healthy', 'Synced', 'Active'))::int AS active,
           COUNT(*) FILTER (WHERE d.status IN ('Failed', 'Degraded', 'Error'))::int AS failed
         FROM deployments d
         JOIN projects p ON p.id = d.project_id
         WHERE p.team_id IN (SELECT team_id FROM team_members WHERE user_id = $1)`,
        [userId],
      ),
      pool.query(
        `SELECT pj.id, pj.requested_name AS project_name, t.name AS team_name, pj.status, pj.created_at
         FROM project_jobs pj
         JOIN teams t ON t.id = pj.team_id
         WHERE pj.team_id IN (SELECT team_id FROM team_members WHERE user_id = $1)
         ORDER BY pj.created_at DESC
         LIMIT 5`,
        [userId],
      ),
      pool.query(
        `SELECT d.id, p.name AS project_name, e.name AS environment, d.status, d.sync_status, d.deployed_at
         FROM deployments d
         JOIN projects p ON p.id = d.project_id
         JOIN environments e ON e.id = d.environment_id
         WHERE p.team_id IN (SELECT team_id FROM team_members WHERE user_id = $1)
         ORDER BY d.deployed_at DESC
         LIMIT 5`,
        [userId],
      ),
    ])

  return {
    totalTeams: teamsRes.rows[0].count,
    totalProjects: projectsRes.rows[0].count,
    totalDevelopers: devsRes.rows[0].count,
    activeDeployments: depCountsRes.rows[0].active,
    failedDeployments: depCountsRes.rows[0].failed,
    recentActivities: recentRes.rows.map((r) => ({
      id: Number(r.id),
      projectName: r.project_name as string,
      teamName: r.team_name as string,
      status: r.status as string,
      createdAt: new Date(r.created_at).toISOString(),
    })),
    deploymentStatus: depListRes.rows.map((r) => ({
      id: Number(r.id),
      projectName: r.project_name as string,
      environment: r.environment as string,
      status: r.status as string,
      syncStatus: r.sync_status as string,
      deployedAt: new Date(r.deployed_at).toISOString(),
    })),
  }
}
