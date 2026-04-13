import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  Clock, Plus, Edit2, Trash2, Play, AlertCircle, Check,
  Zap, CalendarClock, Ban, RefreshCw, X,
} from 'lucide-react'
import {
  fetchCronTriggers,
  fetchAdminClients,
  createCronTrigger,
  updateCronTrigger,
  deleteCronTrigger,
  runCronTrigger,
  type CronTrigger,
  type CronFrequency,
  type DataPeriod,
} from '../../lib/admin-api'
import { formatDateTime } from '../../lib/utils'

// ─── Constants ────────────────────────────────────────────────────────────────

const ENDPOINTS = [
  { id: 'queue-performance',      label: 'Queue Performance' },
  { id: 'agent-kpi-productivity', label: 'Agent Performance' },
  { id: 'case-summary',           label: 'Cases' },
  { id: 'conversation-history',   label: 'Conversations' },
  { id: 'queue-answered',         label: 'Queue Answered' },
  { id: 'summary-productivity',   label: 'Summary Productivity' },
]

const FREQUENCIES: { id: CronFrequency; label: string }[] = [
  { id: 'hourly',  label: 'Hourly'  },
  { id: 'daily',   label: 'Daily'   },
  { id: 'weekly',  label: 'Weekly'  },
  { id: 'monthly', label: 'Monthly' },
]

const DATA_PERIODS: { id: DataPeriod; label: string; sub: string }[] = [
  { id: 'today',        label: 'Today',       sub: 'current day' },
  { id: 'yesterday',    label: 'Yesterday',   sub: 'previous day' },
  { id: 'last_7_days',  label: 'Last 7 days', sub: 'rolling week' },
  { id: 'last_30_days', label: 'Last 30 days',sub: 'rolling month' },
]

const BLANK_FORM = {
  tenantId: '',
  triggerTime: '06:00',
  frequency: 'daily' as CronFrequency,
  dataPeriod: 'yesterday' as DataPeriod,
  selectedEndpoints: [] as string[],
  enabled: true,
}

// ─── Small helpers ────────────────────────────────────────────────────────────

function FreqBadge({ freq }: { freq: CronFrequency }) {
  const colors: Record<CronFrequency, string> = {
    hourly:  'bg-violet-100 text-violet-700',
    daily:   'bg-blue-100   text-blue-700',
    weekly:  'bg-teal-100   text-teal-700',
    monthly: 'bg-orange-100 text-orange-700',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${colors[freq]}`}>
      {freq.charAt(0).toUpperCase() + freq.slice(1)}
    </span>
  )
}

function StatusBadge({ status }: { status: string | null }) {
  if (!status) return <span className="text-slate-400 text-xs">—</span>
  const map: Record<string, string> = {
    success: 'bg-green-100 text-green-700',
    partial: 'bg-amber-100 text-amber-700',
    running: 'bg-blue-100  text-blue-700',
    error:   'bg-red-100   text-red-700',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${map[status] ?? 'bg-slate-100 text-slate-600'}`}>
      {status}
    </span>
  )
}

function dataPeriodLabel(dp: DataPeriod) {
  return DATA_PERIODS.find(d => d.id === dp)?.label ?? dp
}

// ─── Trigger card ─────────────────────────────────────────────────────────────

function TriggerCard({
  trigger,
  runningId,
  onEdit,
  onRun,
  onToggle,
  onDelete,
}: {
  trigger: CronTrigger
  runningId: string | null
  onEdit: (t: CronTrigger) => void
  onRun: (id: string) => void
  onToggle: (id: string, enabled: boolean) => void
  onDelete: (t: CronTrigger) => void
}) {
  const isRunning = runningId === trigger.id

  return (
    <div className={`bg-white rounded-xl border shadow-sm hover:shadow-md transition-shadow overflow-hidden ${
      trigger.enabled ? 'border-slate-200' : 'border-slate-200 opacity-75'
    }`}>
      {/* Accent stripe */}
      <div className={`h-[3px] ${trigger.enabled ? 'bg-blue-500' : 'bg-slate-300'}`} />

      <div className="p-5">
        {/* ── Top row ── */}
        <div className="flex items-start gap-4">
          {/* Clock badge */}
          <div className={`flex-shrink-0 rounded-xl px-3 py-2.5 text-center min-w-[72px] border ${
            trigger.enabled
              ? 'bg-blue-50 border-blue-100'
              : 'bg-slate-50 border-slate-200'
          }`}>
            <p className={`font-mono font-bold text-xl leading-none tracking-tight ${
              trigger.enabled ? 'text-blue-700' : 'text-slate-400'
            }`}>
              {trigger.triggerTime}
            </p>
            <p className={`text-[10px] font-semibold mt-1 uppercase tracking-widest ${
              trigger.enabled ? 'text-blue-400' : 'text-slate-400'
            }`}>
              UTC
            </p>
          </div>

          {/* Title + meta */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-slate-900 font-semibold truncate">{trigger.tenantName}</h3>
              <FreqBadge freq={trigger.frequency} />
              {!trigger.enabled && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500">
                  <Ban className="w-3 h-3" /> Disabled
                </span>
              )}
            </div>
            <p className="text-slate-500 text-sm mt-1">
              <span className="text-slate-700 font-medium">{trigger.selectedEndpoints.length}</span>
              {' endpoint'}{trigger.selectedEndpoints.length !== 1 ? 's' : ''}
              {' · '}
              Data: <span className="text-slate-700 font-medium">{dataPeriodLabel(trigger.dataPeriod)}</span>
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button
              onClick={() => onToggle(trigger.id, !trigger.enabled)}
              title={trigger.enabled ? 'Disable trigger' : 'Enable trigger'}
              className={`p-2 rounded-lg transition-colors text-sm ${
                trigger.enabled
                  ? 'text-blue-500 hover:bg-blue-50'
                  : 'text-slate-400 hover:bg-slate-100'
              }`}
            >
              {trigger.enabled
                ? <Zap className="w-4 h-4 fill-blue-500" />
                : <Zap className="w-4 h-4" />
              }
            </button>
            <button
              onClick={() => onRun(trigger.id)}
              disabled={!!runningId}
              title="Run now"
              className="p-2 rounded-lg text-slate-400 hover:text-green-600 hover:bg-green-50 transition-colors disabled:opacity-40"
            >
              {isRunning
                ? <RefreshCw className="w-4 h-4 animate-spin text-green-600" />
                : <Play className="w-4 h-4" />
              }
            </button>
            <button
              onClick={() => onEdit(trigger)}
              title="Edit"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(trigger)}
              title="Delete"
              className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── Endpoints ── */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {trigger.selectedEndpoints.map(ep => {
            const label = ENDPOINTS.find(e => e.id === ep)?.label ?? ep
            return (
              <span
                key={ep}
                className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200"
              >
                {label}
              </span>
            )
          })}
        </div>

        {/* ── Footer metadata ── */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">Last Run</p>
            <p className="text-sm text-slate-700">
              {trigger.lastRunAt ? formatDateTime(trigger.lastRunAt) : 'Never'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">Last Status</p>
            <StatusBadge status={trigger.lastStatus} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">Created</p>
            <p className="text-sm text-slate-700">{formatDateTime(trigger.createdAt)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Trigger form modal ───────────────────────────────────────────────────────

function TriggerFormModal({
  editing,
  formData,
  setFormData,
  clients,
  formError,
  isSaving,
  onSave,
  onClose,
}: {
  editing: CronTrigger | null
  formData: typeof BLANK_FORM
  setFormData: React.Dispatch<React.SetStateAction<typeof BLANK_FORM>>
  clients: { id: string; name: string }[] | undefined
  formError: string | null
  isSaving: boolean
  onSave: () => void
  onClose: () => void
}) {
  function toggleEndpoint(id: string) {
    setFormData(prev => ({
      ...prev,
      selectedEndpoints: prev.selectedEndpoints.includes(id)
        ? prev.selectedEndpoints.filter(e => e !== id)
        : [...prev.selectedEndpoints, id],
    }))
  }

  const allSelected = formData.selectedEndpoints.length === ENDPOINTS.length

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col">
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <CalendarClock className="w-4 h-4 text-white" />
            </div>
            <h3 className="text-slate-900 font-semibold">
              {editing ? 'Edit Trigger' : 'New Cron Trigger'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">

          {/* Tenant */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
              Tenant
            </label>
            <select
              value={formData.tenantId}
              onChange={e => setFormData(prev => ({ ...prev, tenantId: e.target.value }))}
              disabled={!!editing}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-400 transition"
            >
              <option value="">Select a tenant…</option>
              {clients?.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Schedule — time + frequency in a 2-col grid */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
              Schedule
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-500 mb-1">Time (UTC)</p>
                <input
                  type="time"
                  value={formData.triggerTime}
                  onChange={e => setFormData(prev => ({ ...prev, triggerTime: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Frequency</p>
                <div className="grid grid-cols-2 gap-1 bg-slate-100 rounded-lg p-1">
                  {FREQUENCIES.map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, frequency: f.id }))}
                      className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        formData.frequency === f.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Data period */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
              Data Period
            </label>
            <div className="grid grid-cols-2 gap-2">
              {DATA_PERIODS.map(dp => (
                <button
                  key={dp.id}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, dataPeriod: dp.id }))}
                  className={`flex flex-col items-start px-3 py-2.5 rounded-lg border text-left transition-colors ${
                    formData.dataPeriod === dp.id
                      ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-sm font-semibold ${formData.dataPeriod === dp.id ? 'text-blue-700' : 'text-slate-700'}`}>
                    {dp.label}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5">{dp.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Endpoints */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Endpoints to Sync
              </label>
              <button
                type="button"
                onClick={() =>
                  setFormData(prev => ({
                    ...prev,
                    selectedEndpoints: allSelected ? [] : ENDPOINTS.map(e => e.id),
                  }))
                }
                className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
              >
                {allSelected ? 'Clear all' : 'Select all'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ENDPOINTS.map(ep => {
                const selected = formData.selectedEndpoints.includes(ep.id)
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => toggleEndpoint(ep.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-sm font-medium transition-colors ${
                      selected
                        ? 'border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-500'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-colors ${
                      selected ? 'bg-blue-600 border-blue-600' : 'border-slate-300 bg-white'
                    }`}>
                      {selected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                    </span>
                    {ep.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Enabled toggle */}
          <div className="flex items-center justify-between py-3 px-4 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <p className="text-sm font-semibold text-slate-700">Enable trigger</p>
              <p className="text-xs text-slate-400 mt-0.5">Trigger will be scheduled immediately if enabled</p>
            </div>
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, enabled: !prev.enabled }))}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                formData.enabled ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transform transition-transform ${
                formData.enabled ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </div>

          {/* Form error */}
          {formError && (
            <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              {formError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={isSaving}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
          >
            {isSaving ? 'Saving…' : editing ? 'Update trigger' : 'Create trigger'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Confirm delete modal ─────────────────────────────────────────────────────

function DeleteConfirmModal({
  trigger,
  isDeleting,
  onConfirm,
  onCancel,
}: {
  trigger: CronTrigger
  isDeleting: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <div className="flex items-start gap-4 mb-5">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <Trash2 className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <h3 className="text-slate-900 font-semibold">Delete trigger?</h3>
            <p className="text-slate-500 text-sm mt-1">
              The <span className="font-medium text-slate-700">{trigger.triggerTime} UTC {trigger.frequency}</span> trigger
              for <span className="font-medium text-slate-700">{trigger.tenantName}</span> will be permanently removed.
            </p>
          </div>
        </div>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CronConfigPage() {
  const { getToken } = useClerkAuth()
  const queryClient = useQueryClient()

  const [showForm, setShowForm] = useState(false)
  const [editingTrigger, setEditingTrigger] = useState<CronTrigger | null>(null)
  const [deletingTrigger, setDeletingTrigger] = useState<CronTrigger | null>(null)
  const [formData, setFormData] = useState(BLANK_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [runningId, setRunningId] = useState<string | null>(null)

  const { data: triggers, isLoading, isError } = useQuery({
    queryKey: ['admin', 'cron-triggers'],
    queryFn: () => fetchCronTriggers(getToken),
  })

  const { data: clients } = useQuery({
    queryKey: ['admin', 'clients'],
    queryFn: () => fetchAdminClients(getToken),
  })

  const createMutation = useMutation({
    mutationFn: (data: typeof BLANK_FORM) => createCronTrigger(getToken, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'cron-triggers'] })
      closeForm()
    },
    onError: (err: Error) => setFormError(err.message),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<typeof BLANK_FORM> }) =>
      updateCronTrigger(getToken, id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'cron-triggers'] })
      closeForm()
    },
    onError: (err: Error) => setFormError(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCronTrigger(getToken, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'cron-triggers'] })
      setDeletingTrigger(null)
    },
  })

  const runMutation = useMutation({
    mutationFn: (id: string) => {
      setRunningId(id)
      return runCronTrigger(getToken, id)
    },
    onSettled: () => {
      setRunningId(null)
      setTimeout(() => queryClient.invalidateQueries({ queryKey: ['admin', 'cron-triggers'] }), 3000)
    },
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      updateCronTrigger(getToken, id, { enabled }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'cron-triggers'] }),
  })

  function openCreate() {
    setEditingTrigger(null)
    setFormData({ ...BLANK_FORM, tenantId: clients?.[0]?.id ?? '' })
    setFormError(null)
    setShowForm(true)
  }

  function openEdit(trigger: CronTrigger) {
    setEditingTrigger(trigger)
    setFormData({
      tenantId: trigger.tenantId,
      triggerTime: trigger.triggerTime,
      frequency: trigger.frequency,
      dataPeriod: trigger.dataPeriod,
      selectedEndpoints: trigger.selectedEndpoints,
      enabled: trigger.enabled,
    })
    setFormError(null)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingTrigger(null)
    setFormData(BLANK_FORM)
    setFormError(null)
  }

  function handleSave() {
    setFormError(null)
    if (!formData.tenantId) { setFormError('Please select a tenant.'); return }
    if (formData.selectedEndpoints.length === 0) { setFormError('Select at least one endpoint.'); return }
    if (editingTrigger) {
      updateMutation.mutate({ id: editingTrigger.id, data: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  // Stats
  const total    = triggers?.length ?? 0
  const active   = triggers?.filter(t => t.enabled).length ?? 0
  const disabled = total - active

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-3 gap-4">
          {[0, 1, 2].map(i => <div key={i} className="h-20 bg-slate-200 rounded-xl" />)}
        </div>
        {[0, 1, 2].map(i => <div key={i} className="h-36 bg-slate-200 rounded-xl" />)}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
        <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-3" />
        <p className="text-red-700 font-semibold">Failed to load cron triggers</p>
        <p className="text-red-500 text-sm mt-1">Check your connection and try refreshing the page</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ── Page header ── */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-slate-900 font-bold text-xl">Cron Configuration</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            Schedule automatic data synchronisation with QContact per tenant
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Trigger
        </button>
      </div>

      {/* ── Stats strip ── */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
            <CalendarClock className="w-5 h-5 text-slate-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{total}</p>
            <p className="text-slate-500 text-xs font-medium mt-0.5">Total Triggers</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
            <Zap className="w-5 h-5 text-green-600 fill-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-green-600">{active}</p>
            <p className="text-slate-500 text-xs font-medium mt-0.5">Active</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
            <Ban className="w-5 h-5 text-slate-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-400">{disabled}</p>
            <p className="text-slate-500 text-xs font-medium mt-0.5">Disabled</p>
          </div>
        </div>
      </div>

      {/* ── Triggers list ── */}
      {triggers && triggers.length > 0 ? (
        <div className="space-y-3">
          {triggers.map(trigger => (
            <TriggerCard
              key={trigger.id}
              trigger={trigger}
              runningId={runningId}
              onEdit={openEdit}
              onRun={id => runMutation.mutate(id)}
              onToggle={(id, enabled) => toggleMutation.mutate({ id, enabled })}
              onDelete={setDeletingTrigger}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <Clock className="w-7 h-7 text-slate-400" />
          </div>
          <p className="text-slate-700 font-semibold text-base">No cron triggers yet</p>
          <p className="text-slate-400 text-sm mt-1 max-w-xs mx-auto">
            Create a trigger to schedule automatic data syncs for any tenant
          </p>
          <button
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add your first trigger
          </button>
        </div>
      )}

      {/* ── Form modal ── */}
      {showForm && (
        <TriggerFormModal
          editing={editingTrigger}
          formData={formData}
          setFormData={setFormData}
          clients={clients}
          formError={formError}
          isSaving={isSaving}
          onSave={handleSave}
          onClose={closeForm}
        />
      )}

      {/* ── Delete confirm modal ── */}
      {deletingTrigger && (
        <DeleteConfirmModal
          trigger={deletingTrigger}
          isDeleting={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deletingTrigger.id)}
          onCancel={() => setDeletingTrigger(null)}
        />
      )}
    </div>
  )
}
