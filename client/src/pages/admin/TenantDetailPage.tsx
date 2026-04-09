import { useQuery } from '@tanstack/react-query'
import { Link, useRoute } from 'wouter'
import { ChevronLeft, Save, AlertCircle } from 'lucide-react'
import { useState } from 'react'
import { fetchTenant, fetchReportPermissions, type Tenant, type ReportPermissions } from '../../lib/dummy-data'

const REPORT_MODULES = [
  { key: 'queuePerformance', label: 'Queue Performance', description: 'Inbound call queue analytics' },
  { key: 'agentPerformance', label: 'Agent Performance', description: 'Per-agent productivity metrics' },
  { key: 'productivitySummary', label: 'Productivity Summary', description: 'Ticket and outbound activity' },
  { key: 'conversations', label: 'Conversations', description: 'Call logs with AI summaries and sentiment' },
  { key: 'dispositions', label: 'Dispositions', description: 'Call outcome categorization' },
  { key: 'intervalReports', label: 'Interval Reports', description: 'Hourly bucketed queue metrics' },
  { key: 'cases', label: 'Cases', description: 'Ticket management and resolution times' },
  { key: 'responseTimes', label: 'Response Times', description: 'Per-channel response time analytics' },
]

export default function TenantDetailPage() {
  const [, params] = useRoute('/admin/tenants/:id')
  const tenantId = Number(params?.id)

  const { data: tenant, isLoading } = useQuery({
    queryKey: [`/api/admin/tenants/${tenantId}`],
    queryFn: () => fetchTenant(tenantId),
    enabled: !!tenantId,
  })

  const { data: permissions } = useQuery({
    queryKey: [`/api/admin/tenants/${tenantId}/permissions`],
    queryFn: () => fetchReportPermissions(tenantId),
    enabled: !!tenantId,
  })

  const [localPermissions, setLocalPermissions] = useState<ReportPermissions | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const currentPermissions = localPermissions || permissions

  if (isLoading) return (
    <div className="space-y-4 animate-pulse">
      <div className="h-10 w-32 bg-slate-200 rounded" />
      <div className="h-64 bg-slate-200 rounded-lg" />
    </div>
  )

  if (!tenant) return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
      <div>
        <p className="text-red-900 font-medium">Tenant not found</p>
        <p className="text-red-700 text-sm">The requested tenant could not be loaded.</p>
      </div>
    </div>
  )

  async function handleSave() {
    setIsSaving(true)
    setSaveMessage(null)
    // Simulate API call
    await new Promise(r => setTimeout(r, 500))
    setIsSaving(false)
    setSaveMessage({ type: 'success', text: 'Report permissions updated successfully' })
    setTimeout(() => setSaveMessage(null), 3000)
  }

  function togglePermission(key: keyof ReportPermissions) {
    setLocalPermissions(prev => ({
      ...prev || currentPermissions!,
      [key]: !((prev || permissions)?.[key] ?? false),
    }))
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header with back link */}
      <div className="flex items-center gap-3">
        <Link href="/admin/tenants">
          <a className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors">
            <ChevronLeft className="w-4 h-4" /> Back
          </a>
        </Link>
        <h1 className="text-slate-900 font-semibold text-2xl">{tenant.name}</h1>
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${tenant.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
          {tenant.status}
        </span>
      </div>

      {/* Success message */}
      {saveMessage?.type === 'success' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">
          ✓ {saveMessage.text}
        </div>
      )}

      {/* Tenant info card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-slate-900 font-semibold text-sm mb-4">Tenant Settings</h2>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase">Name</p>
            <p className="text-slate-900 text-sm font-medium mt-1">{tenant.name}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase">Slug</p>
            <p className="text-slate-900 text-sm font-medium mt-1">{tenant.slug}</p>
          </div>
          <div className="col-span-2">
            <p className="text-slate-500 text-xs font-medium uppercase">QContact Base URL</p>
            <p className="text-slate-900 text-sm font-medium mt-1 break-all">{tenant.baseUrl}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase">Contact Email</p>
            <p className="text-slate-900 text-sm font-medium mt-1">{tenant.contactEmail}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase">Status</p>
            <p className="text-slate-900 text-sm font-medium mt-1 capitalize">{tenant.status}</p>
          </div>
        </div>
      </div>

      {/* Report permissions editor */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="mb-6">
          <h2 className="text-slate-900 font-semibold text-sm mb-1">Report Module Visibility</h2>
          <p className="text-slate-500 text-sm">Enable or disable report modules for this tenant. Changes take effect immediately.</p>
        </div>

        <div className="space-y-3">
          {REPORT_MODULES.map(module => {
            const enabled = currentPermissions?.[module.key as keyof ReportPermissions] ?? false
            return (
              <label key={module.key} className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => togglePermission(module.key as keyof ReportPermissions)}
                  className="w-4 h-4 rounded border-slate-300 mt-1 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-slate-900 font-medium text-sm">{module.label}</p>
                  <p className="text-slate-500 text-xs mt-0.5">{module.description}</p>
                </div>
                <span className={`text-xs font-medium px-2 py-1 rounded flex-shrink-0 ${enabled ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                  {enabled ? 'Enabled' : 'Disabled'}
                </span>
              </label>
            )
          })}
        </div>
      </div>

      {/* Save button */}
      <div className="flex gap-3 pt-2">
        <button
          onClick={handleSave}
          disabled={!localPermissions || isSaving}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
        <Link href="/admin/tenants">
          <a className="text-slate-700 hover:text-slate-900 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            Cancel
          </a>
        </Link>
      </div>
    </div>
  )
}
