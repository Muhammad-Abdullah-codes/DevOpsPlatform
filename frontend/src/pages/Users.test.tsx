import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, type AuthUser } from '../context/AuthContext'
import api from '../services/api'
import { Users } from './Users'

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}))

const adminUser: AuthUser = {
  id: 1,
  name: 'Platform Admin',
  email: 'admin@devops-platform.local',
  platformRole: 'Admin',
  memberships: [],
}

const standardUser: AuthUser = {
  id: 2,
  name: 'Alpha Dev',
  email: 'dev@devops-platform.local',
  platformRole: 'User',
  memberships: [],
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('Users page (Admin)', () => {
  it('allows Admin to view and create a user who appears in the list with the right platform role', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        status: 'success',
        data: [
          {
            id: 1,
            name: 'Platform Admin',
            email: 'admin@devops-platform.local',
            platformRole: 'Admin',
            isActive: true,
          },
        ],
      },
    })
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        status: 'success',
        data: {
          id: 2,
          name: 'Alice Developer',
          email: 'alice@devops-platform.local',
          platformRole: 'User',
          isActive: true,
        },
      },
    })

    render(
      <AuthProvider initialUser={adminUser}>
        <Users />
      </AuthProvider>,
    )

    expect(await screen.findByText('Platform Admin')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Alice Developer' },
    })
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'alice@devops-platform.local' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass!123' },
    })
    fireEvent.change(screen.getByLabelText('Platform Role'), {
      target: { value: 'User' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create User' }))

    expect(await screen.findByText('Alice Developer')).toBeInTheDocument()
    expect(screen.getByText('alice@devops-platform.local')).toBeInTheDocument()
  })

  it('hides user management from non-Admins', () => {
    render(
      <AuthProvider initialUser={standardUser}>
        <Users />
      </AuthProvider>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      /Administrator access is required/,
    )
    expect(screen.queryByRole('button', { name: 'Create User' })).not.toBeInTheDocument()
  })
})
