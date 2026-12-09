import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import api from '../services/api'
import { Dashboard } from './Dashboard'

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

const mockedGet = vi.mocked(api.get)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('Dashboard', () => {
  it('renders all six dashboard widgets with live summary counts and API running', async () => {
    mockedGet.mockImplementation(((url: string) => {
      if (url === '/health') {
        return Promise.resolve({
          data: { status: 'success', message: 'DevOps Platform API is running' },
        })
      }
      return Promise.resolve({
        data: {
          status: 'success',
          data: {
            totalProjects: 2,
            totalTeams: 2,
            totalDevelopers: 4,
            activeDeployments: 1,
            failedDeployments: 0,
            recentActivities: [],
            deploymentStatus: [],
          },
        },
      })
    }) as typeof api.get)

    render(<Dashboard />)

    expect(screen.getByText('Total Projects')).toBeInTheDocument()
    expect(screen.getByText('Total Teams')).toBeInTheDocument()
    expect(screen.getByText('Active Deployments')).toBeInTheDocument()
    expect(screen.getByText('Failed Deployments')).toBeInTheDocument()
    expect(screen.getByText('Recent Project Activities')).toBeInTheDocument()
    expect(screen.getByText('Deployment Status')).toBeInTheDocument()

    expect(await screen.findByText('API running')).toBeInTheDocument()
    expect(mockedGet).toHaveBeenCalledWith('/health')
    expect(mockedGet).toHaveBeenCalledWith('/dashboard/summary')
  })

  it('shows API unavailable when /health fails', async () => {
    mockedGet.mockRejectedValue(new Error('Network error'))

    render(<Dashboard />)

    expect(await screen.findByText('API unavailable')).toBeInTheDocument()
  })
})
