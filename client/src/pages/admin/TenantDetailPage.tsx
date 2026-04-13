import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useRoute } from 'wouter'
import { ChevronLeft, Save, AlertCircle } from 'lucide-react'
import {
  fetchAdminClients,
  fetchTenantReports,
  fetchTenantSettings,
  updateTenantInfo,
  updateTenantReportVisibility,
  updateTenantSettings,
} from '../../lib/admin-api'

const tenantInfoSchema = z.object({
  tenantName: z.string().trim().min(2, 'Tenant name must be at least 2 characters'),
  tenantSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Tenant slug can only contain lowercase letters, numbers, and hyphens'),
})

const tenantSettingsSchema = z.object({
  accessToken: z.string().trim().min(1, 'Access token is required'),
  uid: z.string().trim().min(1, 'UID is required'),
  client: z.string().trim().min(1, 'Client is required'),
})

type TenantInfoForm = z.infer<typeof tenantInfoSchema>
type TenantSettingsForm = z.infer<typeof tenantSettingsSchema>

export default function TenantDetailPage() {
  const [, params] = useRoute('/admin/tenants/:id')
  const tenantId = params?.id
  const { getToken } = useClerkAuth()
  const queryClient = useQueryClient()

  const {
    register: registerInfo,
    handleSubmit: handleInfoSubmit,
    formState: { errors: infoErrors },
    reset: resetInfo,
  } = useForm<TenantInfoForm>({
    resolver: zodResolver(tenantInfoSchema),
    defaultValues: {
      tenantName: '',
      tenantSlug: '',
    },
  })

  const {
    register: registerSettings,
    handleSubmit: handleSettingsSubmit,
    formState: { errors: settingsErrors },
    reset: resetSettings,
  } = useForm<TenantSettingsForm>({
    resolver: zodResolver(tenantSettingsSchema),
    defaultValues: {
      accessToken: '',
      uid: '',
      client: '',
    },
  })

  const { data: tenants, isLoading } = useQuery({
    queryKey: ['admin', 'clients'],
    queryFn: () => fetchAdminClients(getToken),
    enabled: !!tenantId,
  })

  const tenant = useMemo(() => tenants?.find(item => item.id === tenantId) ?? null, [tenants, tenantId])

  const { data: settings, isLoading: isLoadingSettings } = useQuery({
    queryKey: ['admin', 'tenant', tenantId, 'settings'],
    queryFn: () => fetchTenantSettings(getToken, tenantId!),
    enabled: !!tenantId,
  })

  const { data: reports, isLoading: isLoadingReports } = useQuery({
    queryKey: ['admin', 'tenant', tenantId, 'reports'],
    queryFn: () => fetchTenantReports(getToken, tenantId!),
    enabled: !!tenantId,
  })

  const [localReports, setLocalReports] = useState<Record<string, boolean> | null>(null)
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (!tenant) return
    resetInfo({
      tenantName: tenant.name,
      tenantSlug: tenant.slug,
    })
  }, [tenant, resetInfo])

  useEffect(() => {
    if (!settings) return
    resetSettings({
      accessToken: settings.accessToken,
      uid: settings.uid,
      client: settings.client,
    })
  }, [settings, resetSettings])

  useEffect(() => {
    if (!reports) return
    setLocalReports(Object.fromEntries(reports.map(item => [item.reportTypeKey, item.enabled])))
  }, [reports])

  const updateTenantInfoMutation = useMutation({
    mutationFn: (values: TenantInfoForm) => updateTenantInfo(getToken, tenantId!, values),
    onSuccess: async () => {
      setSaveMessage({ type: 'success', text: 'Tenant info updated successfully' })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'clients'] })
      setTimeout(() => setSaveMessage(null), 3000)
    },
    onError: (error: Error) => {
      setSaveMessage({ type: 'error', text: error.message })
    },
  })

  const updateTenantSettingsMutation = useMutation({
    mutationFn: (values: TenantSettingsForm) => updateTenantSettings(getToken, tenantId!, values),
    onSuccess: async () => {
      setSaveMessage({ type: 'success', text: 'Tenant credentials updated successfully' })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'tenant', tenantId, 'settings'] })
      setTimeout(() => setSaveMessage(null), 3000)
    },
    onError: (error: Error) => {
      setSaveMessage({ type: 'error', text: error.message })
    },
  })

  const updateReportVisibilityMutation = useMutation({
    mutationFn: async () => {
      if (!reports || !localReports) return

      const updates = reports.filter(item => item.enabled !== localReports[item.reportTypeKey])

      await Promise.all(
        updates.map(item =>
          updateTenantReportVisibility(getToken, tenantId!, {
            reportTypeKey: item.reportTypeKey,
            enabled: localReports[item.reportTypeKey],
          }),
        ),
      )
    },
    onSuccess: async () => {
      setSaveMessage({ type: 'success', text: 'Report visibility updated successfully' })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'tenant', tenantId, 'reports'] })
      setTimeout(() => setSaveMessage(null), 3000)
    },
    onError: (error: Error) => {
      setSaveMessage({ type: 'error', text: error.message })
    },
  })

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

  function toggleReport(key: string) {
    setLocalReports(prev => ({
      ...(prev ?? {}),
      [key]: !(prev?.[key] ?? false),
    }))
  }

  async function handleSaveReports() {
    setSaveMessage(null)
    await updateReportVisibilityMutation.mutateAsync()
  }

  async function onSaveTenantInfo(values: TenantInfoForm) {
    setSaveMessage(null)
    await updateTenantInfoMutation.mutateAsync(values)
  }

  async function onSaveTenantSettings(values: TenantSettingsForm) {
    setSaveMessage(null)
    await updateTenantSettingsMutation.mutateAsync(values)
  }

  const tenantStatus = tenant.adminEmail ? 'active' : 'inactive'

  return (
    <div className="w-full space-y-6">
      {/* Header with back link */}
      <div className="flex items-center gap-3">
        <Link href="/admin/tenants">
          <a className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors">
            <ChevronLeft className="w-4 h-4" /> Back
          </a>
        </Link>
        <h1 className="text-slate-900 font-semibold text-2xl">{tenant.name}</h1>
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${tenantStatus === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
          {tenantStatus}
        </span>
      </div>

      {/* Success message */}
      {saveMessage?.type === 'success' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">
          ✓ {saveMessage.text}
        </div>
      )}

      {saveMessage?.type === 'error' && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {saveMessage.text}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <form onSubmit={handleInfoSubmit(onSaveTenantInfo)} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-slate-900 font-semibold text-sm mb-4">Tenant Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-slate-500 text-xs font-medium uppercase">Name</p>
              <input
                {...registerInfo('tenantName')}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mt-1"
              />
              {infoErrors.tenantName && <p className="text-xs text-red-600 mt-1">{infoErrors.tenantName.message}</p>}
            </div>
            <div>
              <p className="text-slate-500 text-xs font-medium uppercase">Slug</p>
              <input
                {...registerInfo('tenantSlug')}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mt-1"
              />
              {infoErrors.tenantSlug && <p className="text-xs text-red-600 mt-1">{infoErrors.tenantSlug.message}</p>}
            </div>
            <div>
              <p className="text-slate-500 text-xs font-medium uppercase">Admin Email</p>
              <p className="text-slate-900 text-sm font-medium mt-2 break-all">{tenant.adminEmail ?? 'N/A'}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs font-medium uppercase">Created At</p>
              <p className="text-slate-900 text-sm font-medium mt-2">{new Date(tenant.createdAt).toLocaleString()}</p>
            </div>
          </div>

          <div className="flex justify-end mt-6">
            <button
              type="submit"
              disabled={updateTenantInfoMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              {updateTenantInfoMutation.isPending ? 'Saving...' : 'Save Tenant Info'}
            </button>
          </div>
        </form>

        <form onSubmit={handleSettingsSubmit(onSaveTenantSettings)} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-slate-900 font-semibold text-sm mb-4">QContact Credentials</h2>

          {isLoadingSettings ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-10 bg-slate-200 rounded-lg" />
              <div className="h-10 bg-slate-200 rounded-lg" />
              <div className="h-10 bg-slate-200 rounded-lg" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="text-slate-500 text-xs font-medium uppercase">Access Token</label>
                <input
                  {...registerSettings('accessToken')}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mt-1"
                />
                {settingsErrors.accessToken && (
                  <p className="text-xs text-red-600 mt-1">{settingsErrors.accessToken.message}</p>
                )}
              </div>
              <div>
                <label className="text-slate-500 text-xs font-medium uppercase">UID</label>
                <input
                  {...registerSettings('uid')}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mt-1"
                />
                {settingsErrors.uid && <p className="text-xs text-red-600 mt-1">{settingsErrors.uid.message}</p>}
              </div>
              <div>
                <label className="text-slate-500 text-xs font-medium uppercase">Client</label>
                <input
                  {...registerSettings('client')}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mt-1"
                />
                {settingsErrors.client && <p className="text-xs text-red-600 mt-1">{settingsErrors.client.message}</p>}
              </div>
            </div>
          )}

          <div className="flex justify-end mt-6">
            <button
              type="submit"
              disabled={isLoadingSettings || updateTenantSettingsMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              {updateTenantSettingsMutation.isPending ? 'Saving...' : 'Save Credentials'}
            </button>
          </div>
        </form>
      </div>

      {/* Report permissions editor */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="mb-6">
          <h2 className="text-slate-900 font-semibold text-sm mb-1">Report Module Visibility</h2>
          <p className="text-slate-500 text-sm">Enable or disable report modules for this tenant. Changes take effect immediately.</p>
        </div>

        {isLoadingReports ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-12 bg-slate-200 rounded-lg" />
            <div className="h-12 bg-slate-200 rounded-lg" />
            <div className="h-12 bg-slate-200 rounded-lg" />
          </div>
        ) : (
          <div className="space-y-3">
            {reports?.map(report => {
              const enabled = localReports?.[report.reportTypeKey] ?? report.enabled
              return (
                <label key={report.reportTypeKey} className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={() => toggleReport(report.reportTypeKey)}
                    className="w-4 h-4 rounded border-slate-300 mt-1 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-900 font-medium text-sm">{report.reportTypeName}</p>
                    <p className="text-slate-500 text-xs mt-0.5">{report.reportTypeKey}</p>
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded flex-shrink-0 ${enabled ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                    {enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </label>
              )
            })}
          </div>
        )}
      </div>

      {/* Save button */}
      <div className="flex flex-wrap gap-3 pt-2 justify-end">
        <button
          onClick={handleSaveReports}
          disabled={!localReports || isLoadingReports || updateReportVisibilityMutation.isPending}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Save className="w-4 h-4" />
          {updateReportVisibilityMutation.isPending ? 'Saving...' : 'Save Report Visibility'}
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
