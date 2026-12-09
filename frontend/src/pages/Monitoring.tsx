import { ExternalLink } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const GRAFANA_BASE_URL = 'http://localhost:3001'

interface DashboardLink {
  title: string
  description: string
  href: string
  scope: 'all' | 'admin' | 'alpha' | 'beta'
}

const dashboards: DashboardLink[] = [
  {
    title: 'Kubernetes Cluster Dashboard',
    description: 'Cluster-wide node, pod, CPU, and memory health.',
    href: `${GRAFANA_BASE_URL}/dashboards?query=kubernetes`,
    scope: 'admin',
  },
  {
    title: 'Platform Dashboard',
    description: 'Overall platform metrics and alert overview.',
    href: `${GRAFANA_BASE_URL}/dashboards?query=platform`,
    scope: 'admin',
  },
  {
    title: 'Team Alpha Dashboard',
    description: 'Metrics and status for Alpha Development Team workloads (alpha-*).',
    href: `${GRAFANA_BASE_URL}/dashboards?query=alpha`,
    scope: 'alpha',
  },
  {
    title: 'Team Beta Dashboard',
    description: 'Metrics and status for Beta Development Team workloads (beta-*).',
    href: `${GRAFANA_BASE_URL}/dashboards?query=beta`,
    scope: 'beta',
  },
  {
    title: 'Application Dashboard',
    description: 'HTTP request rate, latency, and error rate metrics.',
    href: `${GRAFANA_BASE_URL}/dashboards?query=application`,
    scope: 'all',
  },
  {
    title: 'Loki Log Explorer',
    description: 'Search and filter container logs in Grafana Explore.',
    href: `${GRAFANA_BASE_URL}/explore`,
    scope: 'all',
  },
]

export function Monitoring() {
  const { user } = useAuth()
  const isAdmin = user?.platformRole === 'Admin'
  const teamNames = (user?.memberships ?? []).map((m) =>
    m.teamName.toLowerCase(),
  )
  const isAlpha = teamNames.some((n) => n.includes('alpha'))
  const isBeta = teamNames.some((n) => n.includes('beta'))

  const visibleDashboards = dashboards.filter((d) => {
    if (isAdmin) return true
    if (d.scope === 'all') return true
    if (d.scope === 'alpha') return isAlpha
    if (d.scope === 'beta') return isBeta
    return false
  })

  return (
    <div>
      <div className="page-header">
        <h1>Monitoring</h1>
        <p>
          Grafana dashboards and log exploration scoped to your team. Local
          access:{' '}
          <code>
            kubectl port-forward svc/kube-prometheus-stack-grafana -n monitoring
            3001:80
          </code>
        </p>
      </div>

      <section className="dashboard-panels" aria-label="Grafana dashboards">
        {visibleDashboards.map((d) => (
          <div className="panel-card" key={d.title}>
            <div className="panel-card-header">
              <h2>{d.title}</h2>
            </div>
            <p className="panel-empty" style={{ marginBottom: '0.75rem' }}>
              {d.description}
            </p>
            <a
              href={d.href}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
            >
              <span>Open in Grafana</span>
              <ExternalLink size={14} />
            </a>
          </div>
        ))}
      </section>
    </div>
  )
}
