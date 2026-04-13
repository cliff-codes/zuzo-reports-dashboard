import { useState } from 'react'
import { useLocation } from 'wouter'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, LogOut, RefreshCw } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { fetchAdminClients, type AdminClient } from '../../lib/admin-api'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard/queue-performance': 'Queue Performance',
  '/dashboard/agent-performance': 'Agent Performance',
  '/dashboard/productivity': 'Productivity Summary',
  '/dashboard/conversations': 'Conversations',
  '/dashboard/dispositions': 'Dispositions',
  '/dashboard/interval-reports': 'Interval Reports',
  '/dashboard/cases': 'Cases',
  '/dashboard/response-times': 'Response Times',
  '/admin/tenants': 'Tenants',
  '/admin/cron-config': 'Cron Configuration',
  '/admin/sync-logs': 'Sync Logs',
  '/settings': 'Settings',
}

export default function TopNav() {
  const [location] = useLocation()
  const { user, activeTenantId, activeTenantSlug, switchTenant, logout } = useAuth()
  const { getToken } = useClerkAuth()
  const [tenantMenuOpen, setTenantMenuOpen] = useState(false)
  const [, navigate] = useLocation()

  // Fetch real tenants from API
  const { data: apiTenants = [] } = useQuery({
    queryKey: ['admin', 'clients'],
    queryFn: () => fetchAdminClients(getToken),
    enabled: user?.role === 'super_admin',
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  // Find active tenant from API data
  const activeTenant = apiTenants.find((t: AdminClient) => t.id === activeTenantId)
  const pageTitle = Object.entries(PAGE_TITLES).find(([path]) => location.startsWith(path))?.[1] ?? 'Dashboard'

  function handleLogout() {
    logout()
    navigate('/login')
  }

  function handleSwitchTenant(tenant: AdminClient) {
    switchTenant(tenant.id, tenant.slug)
    setTenantMenuOpen(false)
  }

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0">
      <h1 className="text-slate-900 font-semibold text-base">{pageTitle}</h1>

      <div className="flex items-center gap-3">
        {/* Last sync */}
        {activeTenantSlug && (
          <div className="flex items-center gap-1.5 text-slate-400 text-xs">
            <RefreshCw className="w-3 h-3" />
            <span>Tenant: {activeTenantSlug}</span>
          </div>
        )}

        {/* Tenant switcher (super admin only) */}
        {user?.role === 'super_admin' && (
          <div className="relative">
            <button
              onClick={() => setTenantMenuOpen(o => !o)}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-700 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
              <span className="font-medium">{activeTenant?.name ?? 'Select Tenant'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>
            {tenantMenuOpen && (
              <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1">
                {apiTenants.map((t: AdminClient) => (
                  <button
                    key={t.id}
                    onClick={() => handleSwitchTenant(t)}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-50 transition-colors flex items-center gap-2 ${t.id === activeTenantId ? 'text-blue-600 font-medium' : 'text-slate-700'}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${t.adminEmail ? 'bg-green-500' : 'bg-slate-300'}`} />
                    {t.name}
                  </button>
                ))}
              </div>
            )}
            {/* Overlay to close dropdown */}
            {tenantMenuOpen && (
              <div className="fixed inset-0 z-40" onClick={() => setTenantMenuOpen(false)} />
            )}
          </div>
        )}

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-sm transition-colors"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  )
}
