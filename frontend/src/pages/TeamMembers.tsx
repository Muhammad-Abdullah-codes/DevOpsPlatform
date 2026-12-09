import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

interface TeamInfo {
  id: number
  name: string
  description: string
}

interface TeamMember {
  userId: number
  name: string
  email: string
  role: 'Team Lead' | 'Developer'
}

interface UserOption {
  id: number
  name: string
  email: string
}

export function TeamMembers() {
  const { teamId } = useParams()
  const numericTeamId = Number(teamId)
  const { user } = useAuth()

  const isAdmin = user?.platformRole === 'Admin'
  const isTeamLeadOfThisTeam = Boolean(
    user?.memberships.some(
      (m) => m.teamId === numericTeamId && m.role === 'Team Lead',
    ),
  )
  const canManage = isAdmin || isTeamLeadOfThisTeam

  const [team, setTeam] = useState<TeamInfo | null>(null)
  const [members, setMembers] = useState<TeamMember[]>([])
  const [users, setUsers] = useState<UserOption[]>([])
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedRole, setSelectedRole] = useState<'Developer' | 'Team Lead'>(
    'Developer',
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadData = useCallback(async () => {
    if (!Number.isInteger(numericTeamId) || numericTeamId <= 0) {
      setError('Invalid team ID')
      setLoading(false)
      return
    }
    try {
      setError(null)
      const [teamRes, membersRes] = await Promise.all([
        api.get<{ status: string; data: TeamInfo }>(`/teams/${numericTeamId}`),
        api.get<{ status: string; data: TeamMember[] }>(
          `/teams/${numericTeamId}/members`,
        ),
      ])
      setTeam(teamRes.data.data)
      setMembers(membersRes.data.data)

      if (canManage) {
        const usersRes = await api.get<{ status: string; data: UserOption[] }>(
          '/users',
        )
        setUsers(usersRes.data.data)
      }
    } catch {
      setError('Failed to load team members')
    } finally {
      setLoading(false)
    }
  }, [numericTeamId, canManage])

  useEffect(() => {
    void loadData()
  }, [loadData])

  async function handleAddMember(e: FormEvent) {
    e.preventDefault()
    if (!selectedUserId) return
    setError(null)
    setSubmitting(true)
    try {
      const roleToAssign = isAdmin ? selectedRole : 'Developer'
      const res = await api.post<{ status: string; data: TeamMember }>(
        `/teams/${numericTeamId}/members`,
        { userId: Number(selectedUserId), role: roleToAssign },
      )
      setMembers((prev) => [...prev, res.data.data])
      setSelectedUserId('')
      setSelectedRole('Developer')
    } catch {
      setError('Could not add member to team')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRemove(member: TeamMember) {
    setError(null)
    try {
      await api.delete(`/teams/${numericTeamId}/members/${member.userId}`)
      setMembers((prev) => prev.filter((m) => m.userId !== member.userId))
    } catch {
      setError('Could not remove member')
    }
  }

  const existingMemberIds = new Set(members.map((m) => m.userId))
  const availableUsers = users.filter((u) => !existingMemberIds.has(u.id))

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1>Team Members{team ? ` — ${team.name}` : ''}</h1>
          <p>{team?.description || 'View and manage members of this team.'}</p>
        </div>
        <Link to="/teams" className="btn-secondary">
          Back to Teams
        </Link>
      </div>

      {error && (
        <div className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {canManage && (
        <div className="panel-card" style={{ marginBottom: '1.5rem' }}>
          <div className="panel-card-header">
            <h2>Add Member</h2>
          </div>
          <form onSubmit={handleAddMember} className="portal-form">
            <label className="form-field">
              <span>User</span>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                required
              >
                <option value="">Select a user</option>
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Team Role</span>
              <select
                value={isAdmin ? selectedRole : 'Developer'}
                onChange={(e) =>
                  setSelectedRole(e.target.value as 'Developer' | 'Team Lead')
                }
              >
                <option value="Developer">Developer</option>
                {isAdmin && <option value="Team Lead">Team Lead</option>}
              </select>
            </label>

            <div>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Adding...' : 'Add Member'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <p>Loading members...</p>
      ) : members.length === 0 ? (
        <p className="panel-empty">No members in this team yet.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              {canManage && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const canRemove =
                isAdmin ||
                (isTeamLeadOfThisTeam &&
                  m.role === 'Developer' &&
                  m.userId !== user?.id)
              return (
                <tr key={m.userId}>
                  <td>{m.name}</td>
                  <td>{m.email}</td>
                  <td>{m.role}</td>
                  {canManage && (
                    <td>
                      {canRemove && (
                        <button
                          type="button"
                          className="btn-danger"
                          onClick={() => void handleRemove(m)}
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
