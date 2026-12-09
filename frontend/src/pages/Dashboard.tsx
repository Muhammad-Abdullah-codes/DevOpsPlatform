import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FolderGit2,
  Rocket,
  Users,
} from 'lucide-react'
import api from '../services/api'

type ApiStatus = 'checking' | 'running' | 'unavailable'

interface DashboardSummary {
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

const emptySummary: DashboardSummary = {
  totalProjects: 0,
  totalTeams: 0,
  totalDevelopers: 0,
  activeDeployments: 0,
  failedDeployments: 0,
  recentActivities: [],
  deploymentStatus: [],
}

export function Dashboard() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')
  const [summary, setSummary] = useState<DashboardSummary>(emptySummary)

  useEffect(() => {
    let active = true
    api
      .get<{ status: string; message?: string }>('/health')
      .then((res) => {
        if (!active) return
        setApiStatus(res.data?.status === 'success' ? 'running' : 'unavailable')
      })
      .catch(() => {
        if (!active) return
        setApiStatus('unavailable')
      })

    api
      .get<{ status: string; data: DashboardSummary }>('/dashboard/summary')
      .then((res) => {
        if (!active) return
        if (res.data?.data) {
          setSummary(res.data.data)
        }
      })
      .catch(() => {
        // Keep default zeroes if summary cannot be loaded
      })

    return () => {
      active = false
    }
  }, [])

  const statusText =
    apiStatus === 'running'
      ? 'API running'
      : apiStatus === 'checking'
        ? 'Checking API...'
        : 'API unavailable'

  const statWidgets = [
    { label: 'Total Projects', value: summary.totalProjects, icon: FolderGit2 },
    { label: 'Total Teams', value: summary.totalTeams, icon: Users },
    {
      label: 'Active Deployments',
      value: summary.activeDeployments,
      icon: Rocket,
    },
    {
      label: 'Failed Deployments',
      value: summary.failedDeployments,
      icon: AlertTriangle,
    },
  ]

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1>Dashboard</h1>
          <p>Overview of teams, projects, and deployments.</p>
        </div>
        <span className={`api-status-badge api-status-${apiStatus}`}>
          {statusText}
        </span>
      </div>

      <section className="dashboard-stats" aria-label="Platform statistics">
        {statWidgets.map(({ label, value, icon: Icon }) => (
          <div className="stat-card" key={label}>
            <div className="stat-card-header">
              <span className="stat-card-label">{label}</span>
              <Icon size={18} className="stat-card-icon" />
            </div>
            <div className="stat-card-value">{value}</div>
          </div>
        ))}
      </section>

      <section className="dashboard-panels">
        <div className="panel-card">
          <div className="panel-card-header">
            <Activity size={18} />
            <h2>Recent Project Activities</h2>
          </div>
          {summary.recentActivities.length === 0 ? (
            <p className="panel-empty">No recent project activities yet.</p>
          ) : (
            <ul>
              {summary.recentActivities.map((a) => (
                <li key={a.id}>
                  <strong>{a.projectName}</strong> ({a.teamName}) — {a.status}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel-card">
          <div className="panel-card-header">
            <CheckCircle2 size={18} />
            <h2>Deployment Status</h2>
          </div>
          {summary.deploymentStatus.length === 0 ? (
            <p className="panel-empty">No deployments recorded yet.</p>
          ) : (
            <ul>
              {summary.deploymentStatus.map((d) => (
                <li key={d.id}>
                  <strong>{d.projectName}</strong> [{d.environment}] — {d.status} (
                  {d.syncStatus})
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}
