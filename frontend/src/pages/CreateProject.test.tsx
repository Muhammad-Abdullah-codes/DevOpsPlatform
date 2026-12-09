import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import api from '../services/api'
import { CreateProject } from './CreateProject'

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('CreateProject template selection', () => {
  it('lists both templates from GET /api/templates', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        status: 'success',
        data: [
          {
            id: 1,
            key: 'node-template',
            name: 'Node.js REST API',
            description: 'Express application',
            language: 'JavaScript',
          },
          {
            id: 2,
            key: 'python-template',
            name: 'Python REST API',
            description: 'FastAPI application',
            language: 'Python',
          },
        ],
      },
    })

    render(<CreateProject />)

    expect(await screen.findByText('Node.js REST API')).toBeInTheDocument()
    expect(screen.getByText('Express application')).toBeInTheDocument()
    expect(screen.getByText('Python REST API')).toBeInTheDocument()
    expect(screen.getByText('FastAPI application')).toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith('/templates')
  })
})
