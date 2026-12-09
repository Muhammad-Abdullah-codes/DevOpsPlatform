import { Outlet } from 'react-router-dom'
import { Sidebar } from '../components/Sidebar'

export function MainLayout() {
  return (
    <div className="portal-shell">
      <Sidebar />
      <div className="portal-main">
        <header className="portal-header">
          <span className="portal-header-title">Internal Developer Platform</span>
        </header>
        <main className="portal-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
