import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

interface PlatformUser {
  id: number
  name: string
  email: string
  platformRole: 'Admin' | 'User'
  isActive: boolean
}

export function Users() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<PlatformUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [platformRole, setPlatformRole] = useState<'User' | 'Admin'>('User')
  const [submitting, setSubmitting] = useState(false)

  const isAdmin = currentUser?.platformRole === 'Admin'

  const loadUsers = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false)
      return
    }
    try {
      setError(null)
      const res = await api.get<{ status: string; data: PlatformUser[] }>('/users')
      setUsers(res.data.data)
    } catch {
      setError('Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await api.post<{ status: string; data: PlatformUser }>('/users', {
        name,
        email,
        password,
        platformRole,
      })
      setUsers((prev) => [...prev, res.data.data])
      setName('')
      setEmail('')
      setPassword('')
      setPlatformRole('User')
    } catch {
      setError('Could not create user (check email uniqueness and password length)')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggleActive(target: PlatformUser) {
    setError(null)
    try {
      const res = await api.patch<{ status: string; data: PlatformUser }>(
        `/users/${target.id}`,
        { isActive: !target.isActive },
      )
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? res.data.data : u)),
      )
    } catch {
      setError('Could not update user status')
    }
  }

  if (!isAdmin) {
    return (
      <div className="page-header">
        <h1>Users</h1>
        <p role="alert">Administrator access is required to manage users.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1>Users</h1>
        <p>Create and manage platform accounts and global platform roles.</p>
      </div>

      {error && (
        <div className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <div className="panel-card" style={{ marginBottom: '1.5rem' }}>
        <div className="panel-card-header">
          <h2>Create User</h2>
        </div>
        <form onSubmit={handleCreate} className="portal-form">
          <label className="form-field">
            <span>Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label className="form-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </label>
          <label className="form-field">
            <span>Platform Role</span>
            <select
              value={platformRole}
              onChange={(e) =>
                setPlatformRole(e.target.value as 'User' | 'Admin')
              }
            >
              <option value="User">User</option>
              <option value="Admin">Admin</option>
            </select>
          </label>
          <div>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <p>Loading users...</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Platform Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.platformRole}</td>
                <td>{u.isActive ? 'Active' : 'Inactive'}</td>
                <td>
                  {u.id !== currentUser?.id && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => void handleToggleActive(u)}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
