import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { mockUsers, tenants, reportPermissions, type MockUser, type UserRole, type ReportPermissions } from '../lib/dummy-data'

interface AuthUser {
  id: number
  email: string
  role: UserRole
  tenantId: number | null
  name: string
}

interface AuthContextValue {
  user: AuthUser | null
  activeTenantId: number | null
  activePermissions: ReportPermissions | null
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>
  logout: () => void
  switchTenant: (tenantId: number) => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

const defaultPermissions: ReportPermissions = {
  queuePerformance: false,
  agentPerformance: false,
  productivitySummary: false,
  conversations: false,
  dispositions: false,
  intervalReports: false,
  cases: false,
  responseTimes: false,
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [activeTenantId, setActiveTenantId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('zuzo_user')
    const storedTenant = localStorage.getItem('zuzo_active_tenant')
    if (stored) {
      const parsed: AuthUser = JSON.parse(stored)
      setUser(parsed)
      if (parsed.role === 'super_admin') {
        setActiveTenantId(storedTenant ? Number(storedTenant) : tenants[0].id)
      } else {
        setActiveTenantId(parsed.tenantId)
      }
    }
    setIsLoading(false)
  }, [])

  const activePermissions: ReportPermissions | null = activeTenantId
    ? (reportPermissions[activeTenantId] ?? defaultPermissions)
    : null

  async function login(email: string, password: string) {
    const found = mockUsers.find(
      (u: MockUser) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    )
    if (!found) return { ok: false, error: 'Invalid email or password' }
    const authUser: AuthUser = { id: found.id, email: found.email, role: found.role, tenantId: found.tenantId, name: found.name }
    setUser(authUser)
    const tid = found.role === 'super_admin' ? tenants[0].id : found.tenantId
    setActiveTenantId(tid)
    localStorage.setItem('zuzo_user', JSON.stringify(authUser))
    if (tid) localStorage.setItem('zuzo_active_tenant', String(tid))
    return { ok: true }
  }

  function logout() {
    setUser(null)
    setActiveTenantId(null)
    localStorage.removeItem('zuzo_user')
    localStorage.removeItem('zuzo_active_tenant')
  }

  function switchTenant(tenantId: number) {
    if (user?.role !== 'super_admin') return
    setActiveTenantId(tenantId)
    localStorage.setItem('zuzo_active_tenant', String(tenantId))
  }

  return (
    <AuthContext.Provider value={{ user, activeTenantId, activePermissions, login, logout, switchTenant, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
