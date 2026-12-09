import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, type AuthUser } from '../context/AuthContext'
import api from '../services/api'
import { TeamMembers } from './TeamMembers'
import { Teams } from './Teams'

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

const adminUser: AuthUser = {
  id: 1,
  name: 'Platform Admin',
  email: 'admin@devops-platform.local',
  platformRole: 'Admin',
  memberships: [],
}

const alphaLeadUser: AuthUser = {
  id: 2,
  name: 'Alpha Lead',
  email: 'lead@alpha.local',
  platformRole: 'User',
  memberships: [
    { teamId: 10, teamName: 'Alpha Development Team', role: 'Team Lead' },
  ],
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('Teams and TeamMembers pages', () => {
  it('allows Admin to create a team in Teams.tsx', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { status: 'success', data: [] },
    })
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        status: 'success',
        data: {
          id: 10,
          name: 'Alpha Development Team',
          description: 'Alpha team',
          memberCount: 0,
        },
      },
    })

    render(
      <MemoryRouter>
        <AuthProvider initialUser={adminUser}>
          <Teams />
        </AuthProvider>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Team Name'), {
      target: { value: 'Alpha Development Team' },
    })
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Alpha team' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create Team' }))

    expect(
      await screen.findByText('Alpha Development Team'),
    ).toBeInTheDocument()
  })

  it('offers both Developer and Team Lead roles to Admin, but only Developer to Team Lead', async () => {
    const mockTeamGet = (url: string) => {
      if (url === '/teams/10') {
        return Promise.resolve({
          data: {
            status: 'success',
            data: { id: 10, name: 'Alpha Development Team', description: 'Alpha' },
          },
        })
      }
      if (url === '/teams/10/members') {
        return Promise.resolve({
          data: {
            status: 'success',
            data: [
              {
                userId: 2,
                name: 'Alpha Lead',
                email: 'lead@alpha.local',
                role: 'Team Lead',
              },
              {
                userId: 3,
                name: 'Alpha Dev',
                email: 'dev@alpha.local',
                role: 'Developer',
              },
            ],
          },
        })
      }
      return Promise.resolve({
        data: {
          status: 'success',
          data: [
            { id: 4, name: 'New Dev', email: 'newdev@alpha.local' },
          ],
        },
      })
    }

    // 1. Admin view: both Team Lead and Developer options exist
    vi.mocked(api.get).mockImplementation(mockTeamGet as typeof api.get)
    render(
      <MemoryRouter initialEntries={['/teams/10/members']}>
        <AuthProvider initialUser={adminUser}>
          <Routes>
            <Route path="/teams/:teamId/members" element={<TeamMembers />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Alpha Lead')).toBeInTheDocument()
    const adminRoleSelect = screen.getByLabelText('Team Role')
    expect(adminRoleSelect).toHaveTextContent('Developer')
    expect(adminRoleSelect).toHaveTextContent('Team Lead')

    cleanup()
    vi.clearAllMocks()

    // 2. Team Lead view: Team Lead option is NOT offered; Remove button only for Developer
    vi.mocked(api.get).mockImplementation(mockTeamGet as typeof api.get)
    vi.mocked(api.delete).mockResolvedValueOnce({ status: 204 })

    render(
      <MemoryRouter initialEntries={['/teams/10/members']}>
        <AuthProvider initialUser={alphaLeadUser}>
          <Routes>
            <Route path="/teams/:teamId/members" element={<TeamMembers />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Alpha Dev')).toBeInTheDocument()
    const leadRoleSelect = screen.getByLabelText('Team Role')
    expect(leadRoleSelect).toHaveTextContent('Developer')
    expect(leadRoleSelect).not.toHaveTextContent('Team Lead')

    const removeButtons = screen.getAllByRole('button', { name: 'Remove' })
    expect(removeButtons).toHaveLength(1)
    fireEvent.click(removeButtons[0])
    expect(api.delete).toHaveBeenCalledWith('/teams/10/members/3')
  })
})
