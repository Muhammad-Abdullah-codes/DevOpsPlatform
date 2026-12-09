import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { MainLayout } from './layouts/MainLayout'
import { CreateProject } from './pages/CreateProject'
import { Dashboard } from './pages/Dashboard'
import { DeploymentDetails } from './pages/DeploymentDetails'
import { Deployments } from './pages/Deployments'
import { Documentation } from './pages/Documentation'
import { Login } from './pages/Login'
import { Monitoring } from './pages/Monitoring'
import { ProjectDetails } from './pages/ProjectDetails'
import { Projects } from './pages/Projects'
import { Security } from './pages/Security'
import { TeamMembers } from './pages/TeamMembers'
import { Teams } from './pages/Teams'
import { Users } from './pages/Users'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/teams/:teamId/members" element={<TeamMembers />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/new" element={<CreateProject />} />
          <Route path="/projects/:projectId" element={<ProjectDetails />} />
          <Route path="/deployments" element={<Deployments />} />
          <Route path="/deployments/:deploymentId" element={<DeploymentDetails />} />
          <Route path="/security" element={<Security />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/documentation" element={<Documentation />} />
          <Route path="/users" element={<Users />} />
        </Route>
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
