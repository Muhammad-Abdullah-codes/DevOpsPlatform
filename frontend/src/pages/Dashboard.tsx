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

const statWidgets = [
  { label: 'Total Projects', value: 0, icon: FolderGit2 },
  { label: 'Total Teams', value: 0, icon: Users },
  { label: 'Active Deployments', value: 0, icon: Rocket },
  { label: 'Failed Deployments', value: 0, icon: AlertTriangle },
]

type ApiStatus = 'checking' | 'running' | 'unavailable'

export function Dashboard() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')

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
          <p className="panel-empty">No recent project activities yet.</p>
        </div>

        <div className="panel-card">
          <div className="panel-card-header">
            <CheckCircle2 size={18} />
            <h2>Deployment Status</h2>
          </div>
          <p className="panel-empty">No deployments recorded yet.</p>
        </div>
      </section>
    </div>
  )
}
