import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FolderGit2,
  Rocket,
  Users,
} from 'lucide-react'

const statWidgets = [
  { label: 'Total Projects', value: 0, icon: FolderGit2 },
  { label: 'Total Teams', value: 0, icon: Users },
  { label: 'Active Deployments', value: 0, icon: Rocket },
  { label: 'Failed Deployments', value: 0, icon: AlertTriangle },
]

export function Dashboard() {
  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Overview of teams, projects, and deployments.</p>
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
