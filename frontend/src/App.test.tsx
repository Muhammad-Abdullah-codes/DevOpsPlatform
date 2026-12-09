import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from './App'
import { AuthProvider, type AuthUser } from './context/AuthContext'
import api from './services/api'

vi.mock('./services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./services/api')>()
  return {
    ...actual,
    default: {
      ...actual.default,
      get: vi.fn().mockResolvedValue({ data: { status: 'success' } }),
      post: vi.fn(),
    },
  }
})

const adminUser: AuthUser = {
  id: 1,
  name: 'Platform Administrator',
  email: 'admin@devops-platform.local',
  platformRole: 'Admin',
  memberships: [],
}

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.clearAllMocks()
})

describe('App authentication, protected routes and sidebar navigation', () => {
  const sidebarLinks = [
    { label: 'Dashboard', heading: 'Dashboard' },
    { label: 'Teams', heading: 'Teams' },
    { label: 'All Projects', heading: 'Projects' },
    { label: 'Create Project', heading: 'Create Project' },
    { label: 'Deployments', heading: 'Deployments' },
    { label: 'Security', heading: 'Security' },
    { label: 'Monitoring', heading: 'Monitoring' },
    { label: 'Documentation', heading: 'Documentation' },
    { label: 'Users', heading: 'Users' },
  ]

  it('redirects unauthenticated users from protected routes to /login', () => {
    render(
      <MemoryRouter initialEntries={['/projects']}>
        <AuthProvider initialUser={null}>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Sign in' }),
    ).toBeInTheDocument()
  })

  it('logs in via Login page and reaches the Dashboard, then logs out back to Login', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        status: 'success',
        data: { token: 'fake-jwt-token', user: adminUser },
      },
    })
    vi.mocked(api.post).mockResolvedValueOnce({ status: 204 })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider initialUser={null}>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'admin@devops-platform.local' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPassword!123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dashboard' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }))
    expect(
      await screen.findByRole('button', { name: 'Sign in' }),
    ).toBeInTheDocument()
  })

  it('shows all sidebar links and navigates to every route for an authenticated Admin', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider initialUser={adminUser}>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    )

    for (const { label, heading } of sidebarLinks) {
      fireEvent.click(screen.getByRole('link', { name: label }))
      expect(
        screen.getByRole('heading', { level: 1, name: heading }),
      ).toBeInTheDocument()
    }
  })
})
