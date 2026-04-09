import { useQuery } from '@tanstack/react-query'
import { Link } from 'wouter'
import { Building2, ExternalLink, CheckCircle, XCircle, ChevronRight } from 'lucide-react'
import { fetchTenants, fetchCronRuns } from '../../lib/dummy-data'
import { formatDateTime } from '../../lib/utils'

export default function TenantsPage() {
  const { data: tenants, isLoading } = useQuery({
    queryKey: ['/api/admin/tenants'],
    queryFn: fetchTenants,
  })
  const { data: runs } = useQuery({
    queryKey: ['/api/admin/sync-logs'],
    queryFn: fetchCronRuns,
  })

  if (isLoading) return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 bg-slate-200 rounded-xl" />)}
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Tenants</h2>
          <p className="text-slate-500 text-sm">Manage client tenants, credentials, and report permissions</p>
        </div>
        <button className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          + Add Tenant
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-slate-900">{tenants?.length ?? 0}</p>
          <p className="text-slate-500 text-sm mt-1">Total Tenants</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-green-600">{tenants?.filter(t => t.status === 'active').length ?? 0}</p>
          <p className="text-slate-500 text-sm mt-1">Active</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-slate-400">{tenants?.filter(t => t.status === 'inactive').length ?? 0}</p>
          <p className="text-slate-500 text-sm mt-1">Inactive</p>
        </div>
      </div>

      {/* Tenant cards */}
      <div className="space-y-3">
        {tenants?.map(tenant => {
          const lastRun = runs?.filter(r => r.tenantId === tenant.id).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]
          return (
            <div key={tenant.id} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-5 h-5 text-slate-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-slate-900 font-semibold">{tenant.name}</h3>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${tenant.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                          {tenant.status === 'active' ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {tenant.status}
                        </span>
                      </div>
                      <p className="text-slate-500 text-sm mt-0.5">{tenant.contactEmail}</p>
                    </div>
                  </div>
                  <Link href={`/admin/tenants/${tenant.id}`}>
                    <a className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors">
                      Manage <ChevronRight className="w-4 h-4" />
                    </a>
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Base URL</p>
                    <div className="flex items-center gap-1 mt-1">
                      <p className="text-sm text-slate-700 truncate">{tenant.baseUrl}</p>
                      <ExternalLink className="w-3 h-3 text-slate-400 flex-shrink-0" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Last Sync</p>
                    <p className="text-sm text-slate-700 mt-1">
                      {tenant.lastSync ? formatDateTime(tenant.lastSync) : <span className="text-slate-400">Never</span>}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Last Run Status</p>
                    <div className="mt-1">
                      {lastRun ? (
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                          lastRun.status === 'success' ? 'bg-green-100 text-green-700' :
                          lastRun.status === 'partial' ? 'bg-amber-100 text-amber-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {lastRun.status}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-sm">—</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
