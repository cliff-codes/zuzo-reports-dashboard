import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth as useClerkAuth, useClerk } from '@clerk/clerk-react'
import { useQuery } from '@tanstack/react-query'
import { type ReportPermissions } from '../lib/dummy-data'
import { fetchAdminClients, type AdminClient } from '../lib/admin-api'

interface AuthUser {
  id: string
  email: string
  role: 'super_admin' | 'tenant_admin'
  tenantId: string | null
  tenantSlug: string | null
  name: string
  permissions: string[]
}

interface AuthContextValue {
  user: AuthUser | null
  isSignedIn: boolean
  activeTenantId: string | null
  activeTenantSlug: string | null
  activePermissions: ReportPermissions | null
  authError: string | null
  login: () => Promise<{ ok: boolean; error?: string }>
  logout: () => void
  switchTenant: (tenantId: string, tenantSlug?: string) => void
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

const allPermissions: ReportPermissions = {
  queuePerformance: true,
  agentPerformance: true,
  productivitySummary: true,
  conversations: true,
  dispositions: true,
  intervalReports: true,
  cases: true,
  responseTimes: true,
}

type BackendUserPayload = {
  user: {
    id: string
    email: string
    role: 'super_admin' | 'tenant_admin'
    tenantId: string | null
    tenantSlug: string | null
    permissions: string[]
  }
}

async function fetchAuthenticatedUser(getToken: () => Promise<string | null>): Promise<AuthUser> {
  const token = await getToken()
  if (!token) throw new Error('Missing Clerk token')

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000'
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }

  const syncResponse = await fetch(`${apiBaseUrl}/api/auth/sync`, {
    method: 'POST',
    headers: authHeaders,
  })
  if (!syncResponse.ok) throw new Error(`Failed to sync user (${syncResponse.status})`)

  const meResponse = await fetch(`${apiBaseUrl}/api/auth/me`, { headers: authHeaders })
  if (!meResponse.ok) throw new Error(`Failed to load user (${meResponse.status})`)

  const mePayload = (await meResponse.json()) as BackendUserPayload
  const backendUser = mePayload.user
  const displayName = backendUser.email.split('@')[0].replace(/[._-]/g, ' ')
  const name = displayName
    .split(' ')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

  return {
    id: backendUser.id,
    email: backendUser.email,
    role: backendUser.role,
    tenantId: backendUser.tenantId,
    tenantSlug: backendUser.tenantSlug,
    name: name || backendUser.email,
    permissions: backendUser.permissions,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth()
  const { redirectToSignIn, signOut } = useClerk()
  const [activeTenantId, setActiveTenantId] = useState<string | null>(null)
  const [activeTenantSlug, setActiveTenantSlug] = useState<string | null>(null)

  const authQuery = useQuery({
    queryKey: ['auth', 'me'],
    enabled: isLoaded && !!isSignedIn,
    retry: false,
    staleTime: 60_000,
    queryFn: () => fetchAuthenticatedUser(getToken),
  })

  // Fetch tenants only for super admin (needed to set default active tenant)
  const tenantsQuery = useQuery({
    queryKey: ['admin', 'clients'],
    queryFn: () => fetchAdminClients(getToken),
    enabled: isLoaded && !!isSignedIn && authQuery.data?.role === 'super_admin',
    staleTime: 5 * 60 * 1000,
  })

  const user = authQuery.data ?? null
  const authError = authQuery.isError ? (authQuery.error as Error).message : null
  const isLoading =
    !isLoaded ||
    (!!isSignedIn && authQuery.isPending) ||
    (user?.role === 'super_admin' && tenantsQuery.isPending)

  // Initialise the active tenant whenever user or tenant list changes
  useEffect(() => {
    if (!isSignedIn || !user) {
      setActiveTenantId(null)
      setActiveTenantSlug(null)
      return
    }

    if (user.role === 'super_admin') {
      const apiTenants = tenantsQuery.data ?? []
      if (apiTenants.length === 0) return // wait for tenants to load

      const storedId = localStorage.getItem('zuzo_active_tenant')
      const storedTenant = storedId
        ? apiTenants.find((t: AdminClient) => t.id === storedId)
        : null

      if (storedTenant) {
        setActiveTenantId(storedTenant.id)
        setActiveTenantSlug(storedTenant.slug)
      } else {
        // Default to first tenant
        const first = apiTenants[0]!
        setActiveTenantId(first.id)
        setActiveTenantSlug(first.slug)
        localStorage.setItem('zuzo_active_tenant', first.id)
      }
    } else {
      // Tenant admin — use their own tenant (slug comes from the backend)
      setActiveTenantId(user.tenantId)
      setActiveTenantSlug(user.tenantSlug)
    }
  }, [isSignedIn, user?.id, user?.role, user?.tenantId, user?.tenantSlug, tenantsQuery.data])

  useEffect(() => {
    if (authQuery.isError) {
      console.error('Failed to sync auth state with backend', authQuery.error)
    }
  }, [authQuery.error, authQuery.isError])

  // Derive report-level permissions from backend permission strings
  const activePermissions = useMemo<ReportPermissions | null>(() => {
    if (!user) return null
    if (user.role === 'super_admin') return allPermissions
    // Tenant admin: grant access to all reports if they have the read permission
    if (user.permissions.includes('reports.read.tenant')) return allPermissions
    return defaultPermissions
  }, [user])

  async function login() {
    try {
      await redirectToSignIn({ redirectUrl: `${window.location.origin}/` })
      return { ok: true }
    } catch {
      return { ok: false, error: 'Unable to open Clerk sign-in flow' }
    }
  }

  function logout() {
    setActiveTenantId(null)
    setActiveTenantSlug(null)
    localStorage.removeItem('zuzo_active_tenant')
    void signOut({ redirectUrl: `${window.location.origin}/login` })
  }

  function switchTenant(tenantId: string, tenantSlug?: string) {
    if (user?.role !== 'super_admin') return
    setActiveTenantId(tenantId)
    if (tenantSlug) setActiveTenantSlug(tenantSlug)
    localStorage.setItem('zuzo_active_tenant', tenantId)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isSignedIn: !!isSignedIn,
        activeTenantId,
        activeTenantSlug,
        activePermissions,
        authError,
        login,
        logout,
        switchTenant,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
