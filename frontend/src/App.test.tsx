import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import App, { AppRoutes } from './App'

afterEach(() => {
  cleanup()
})

describe('App navigation and sidebar', () => {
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

  it('renders without crashing and shows all sidebar links', () => {
    render(<App />)
    for (const { label } of sidebarLinks) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
    }
  })

  it('navigates to every sidebar route and renders its page heading', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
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
