import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

interface TeamItem {
  id: number
  name: string
  description: string
  memberCount: number
  myRole?: 'Team Lead' | 'Developer' | null
}

export function Teams() {
  const { user } = useAuth()
  const isAdmin = user?.platformRole === 'Admin'

  const [teams, setTeams] = useState<TeamItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadTeams = useCallback(async () => {
    try {
      setError(null)
      const res = await api.get<{ status: string; data: TeamItem[] }>('/teams')
      setTeams(res.data.data)
    } catch {
      setError('Failed to load teams')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadTeams()
  }, [loadTeams])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await api.post<{ status: string; data: TeamItem }>('/teams', {
        name,
        description,
      })
      setTeams((prev) => [...prev, res.data.data])
      setName('')
      setDescription('')
    } catch {
      setError('Could not create team')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Teams</h1>
        <p>Manage development teams and memberships.</p>
      </div>

      {error && (
        <div className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {isAdmin && (
        <div className="panel-card" style={{ marginBottom: '1.5rem' }}>
          <div className="panel-card-header">
            <h2>Create Team</h2>
          </div>
          <form onSubmit={handleCreate} className="portal-form">
            <label className="form-field">
              <span>Team Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alpha Development Team"
                required
              />
            </label>
            <label className="form-field">
              <span>Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Team description"
              />
            </label>
            <div>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Team'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <p>Loading teams...</p>
      ) : teams.length === 0 ? (
        <p className="panel-empty">No teams found.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Team</th>
              <th>Description</th>
              <th>Members</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.description}</td>
                <td>{t.memberCount}</td>
                <td>
                  <Link
                    to={`/teams/${t.id}/members`}
                    className="btn-secondary"
                  >
                    Manage Members
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
