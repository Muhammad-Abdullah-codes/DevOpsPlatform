import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AuthProvider, type AuthUser } from '../context/AuthContext'
import { Monitoring } from './Monitoring'

const adminUser: AuthUser = {
  id: 1,
  name: 'Admin',
  email: 'admin@devops-platform.local',
  platformRole: 'Admin',
  memberships: [],
}

const alphaUser: AuthUser = {
  id: 2,
  name: 'Alpha Dev',
  email: 'alpha@devops-platform.local',
  platformRole: 'User',
  memberships: [
    { teamId: 1, teamName: 'Alpha Development Team', role: 'Developer' },
  ],
}

const betaUser: AuthUser = {
  id: 3,
  name: 'Beta Dev',
  email: 'beta@devops-platform.local',
  platformRole: 'User',
  memberships: [
    { teamId: 2, teamName: 'Beta Development Team', role: 'Developer' },
  ],
}

afterEach(() => {
  cleanup()
})

describe('Monitoring page', () => {
  it('shows all dashboards to Admin', () => {
    render(
      <AuthProvider initialUser={adminUser}>
        <Monitoring />
      </AuthProvider>,
    )

    expect(screen.getByText('Kubernetes Cluster Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Platform Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Team Alpha Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Team Beta Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Application Dashboard')).toBeInTheDocument()
  })

  it('scopes dashboard links to Team Alpha for Alpha members', () => {
    render(
      <AuthProvider initialUser={alphaUser}>
        <Monitoring />
      </AuthProvider>,
    )

    expect(screen.getByText('Team Alpha Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Application Dashboard')).toBeInTheDocument()
    expect(screen.queryByText('Team Beta Dashboard')).not.toBeInTheDocument()
    expect(screen.queryByText('Platform Dashboard')).not.toBeInTheDocument()
  })

  it('scopes dashboard links to Team Beta for Beta members', () => {
    render(
      <AuthProvider initialUser={betaUser}>
        <Monitoring />
      </AuthProvider>,
    )

    expect(screen.getByText('Team Beta Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Application Dashboard')).toBeInTheDocument()
    expect(screen.queryByText('Team Alpha Dashboard')).not.toBeInTheDocument()
  })
})
