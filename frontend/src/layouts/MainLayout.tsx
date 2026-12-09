import { LogOut } from 'lucide-react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Sidebar } from '../components/Sidebar'
import { useAuth } from '../context/AuthContext'

export function MainLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="portal-shell">
      <Sidebar />
      <div className="portal-main">
        <header className="portal-header">
          <span className="portal-header-title">Internal Developer Platform</span>
          {user && (
            <div className="portal-header-user">
              <span className="portal-user-meta">
                {user.name} ({user.platformRole})
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleLogout}
              >
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </header>
        <main className="portal-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
