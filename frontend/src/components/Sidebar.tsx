import {
  Activity,
  BookOpen,
  FolderGit2,
  LayoutDashboard,
  PlusCircle,
  Rocket,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function Sidebar() {
  const { user } = useAuth()
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `sidebar-link${isActive ? ' active' : ''}`

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar-brand">
        <span className="sidebar-brand-title">DevOps Platform</span>
        <span className="sidebar-brand-sub">Developer Portal</span>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" end className={linkClass}>
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/teams" className={linkClass}>
          <Users size={18} />
          <span>Teams</span>
        </NavLink>

        <div className="sidebar-section">
          <div className="sidebar-section-label">Projects</div>
          <NavLink to="/projects" end className={linkClass}>
            <FolderGit2 size={18} />
            <span>All Projects</span>
          </NavLink>
          <NavLink to="/projects/new" className={linkClass}>
            <PlusCircle size={18} />
            <span>Create Project</span>
          </NavLink>
        </div>

        <NavLink to="/deployments" className={linkClass}>
          <Rocket size={18} />
          <span>Deployments</span>
        </NavLink>

        <NavLink to="/security" className={linkClass}>
          <ShieldCheck size={18} />
          <span>Security</span>
        </NavLink>

        <NavLink to="/monitoring" className={linkClass}>
          <Activity size={18} />
          <span>Monitoring</span>
        </NavLink>

        <NavLink to="/documentation" className={linkClass}>
          <BookOpen size={18} />
          <span>Documentation</span>
        </NavLink>

        {user?.platformRole === 'Admin' && (
          <div className="sidebar-section">
            <div className="sidebar-section-label">Administration</div>
            <NavLink to="/users" className={linkClass}>
              <UserCog size={18} />
              <span>Users</span>
            </NavLink>
          </div>
        )}
      </nav>
    </aside>
  )
}
