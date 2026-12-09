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
  it('renders all six dashboard widgets and shows API running when /health succeeds', async () => {
    mockedGet.mockResolvedValueOnce({
      data: { status: 'success', message: 'DevOps Platform API is running' },
    })

    render(<Dashboard />)

    expect(screen.getByText('Total Projects')).toBeInTheDocument()
    expect(screen.getByText('Total Teams')).toBeInTheDocument()
    expect(screen.getByText('Active Deployments')).toBeInTheDocument()
    expect(screen.getByText('Failed Deployments')).toBeInTheDocument()
    expect(screen.getByText('Recent Project Activities')).toBeInTheDocument()
    expect(screen.getByText('Deployment Status')).toBeInTheDocument()

    expect(await screen.findByText('API running')).toBeInTheDocument()
    expect(mockedGet).toHaveBeenCalledWith('/health')
  })

  it('shows API unavailable when /health fails', async () => {
    mockedGet.mockRejectedValueOnce(new Error('Network error'))

    render(<Dashboard />)

    expect(await screen.findByText('API unavailable')).toBeInTheDocument()
  })
})
