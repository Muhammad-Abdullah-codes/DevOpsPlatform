import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Dashboard } from './Dashboard'

describe('Dashboard', () => {
  it('renders all six dashboard widgets', () => {
    render(<Dashboard />)

    expect(screen.getByText('Total Projects')).toBeInTheDocument()
    expect(screen.getByText('Total Teams')).toBeInTheDocument()
    expect(screen.getByText('Active Deployments')).toBeInTheDocument()
    expect(screen.getByText('Failed Deployments')).toBeInTheDocument()
    expect(screen.getByText('Recent Project Activities')).toBeInTheDocument()
    expect(screen.getByText('Deployment Status')).toBeInTheDocument()
  })
})
