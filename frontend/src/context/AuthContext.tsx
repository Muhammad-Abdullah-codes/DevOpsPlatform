import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import api, { getAuthToken, setAuthToken } from '../services/api'

export interface UserMembership {
  teamId: number
  teamName: string
  role: 'Team Lead' | 'Developer'
}

export interface AuthUser {
  id: number
  name: string
  email: string
  platformRole: 'Admin' | 'User'
  memberships: UserMembership[]
}

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({
  children,
  initialUser = null,
}: {
  children: ReactNode
  initialUser?: AuthUser | null
}) {
  const [user, setUser] = useState<AuthUser | null>(initialUser)
  const [loading, setLoading] = useState<boolean>(
    initialUser === null && Boolean(getAuthToken()),
  )

  const refreshUser = useCallback(async () => {
    const token = getAuthToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const res = await api.get<{ status: string; data: AuthUser }>('/auth/me')
      setUser(res.data.data)
    } catch {
      setAuthToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialUser === null && getAuthToken()) {
      void refreshUser()
    }
  }, [initialUser, refreshUser])

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<{
      status: string
      data: { token: string; user: AuthUser }
    }>('/auth/login', { email, password })
    setAuthToken(res.data.data.token)
    setUser(res.data.data.user)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Clear local session even if token is already expired or server unreachable
    } finally {
      setAuthToken(null)
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
