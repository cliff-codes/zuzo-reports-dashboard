import { useQuery } from '@tanstack/react-query'
import { CheckCircle, AlertCircle, XCircle, Clock } from 'lucide-react'
import DataTable, { type Column } from '../../components/shared/DataTable'
import { fetchCronRuns, type CronRun } from '../../lib/dummy-data'
import { formatDateTime, formatDuration } from '../../lib/utils'

const syncColumns: Column<CronRun>[] = [
  { key: 'tenantId', label: 'Tenant ID', sortable: true, align: 'center', render: v => `Tenant ${v}` },
  { key: 'endpoints', label: 'Endpoints Synced', sortable: false, render: v => (v as string[]).join(', ') },
  { key: 'startedAt', label: 'Started', sortable: true, render: v => formatDateTime(v as string) },
  { key: 'completedAt', label: 'Completed', sortable: true, render: v => v ? formatDateTime(v as string) : '—' },
  { key: 'duration', label: 'Duration', sortable: true, align: 'right', render: v => v ? formatDuration(v as number) : '—' },
  { key: 'status', label: 'Status', sortable: true, align: 'center', render: v => {
    const status = v as string
    const icon = status === 'success' ? <CheckCircle className="w-4 h-4" /> :
                 status === 'partial' ? <AlertCircle className="w-4 h-4" /> :
                 <XCircle className="w-4 h-4" />
    const color = status === 'success' ? 'text-green-600' :
                  status === 'partial' ? 'text-amber-600' :
                  'text-red-600'
    return <div className={`flex items-center justify-center gap-1 ${color}`}>{icon} {status}</div>
  }},
  { key: 'recordsInserted', label: 'Records Inserted', sortable: true, align: 'right' },
]

export default function SyncLogsPage() {
  const { data: runs, isLoading } = useQuery({
    queryKey: ['/api/admin/sync-logs'],
    queryFn: fetchCronRuns,
  })

  if (isLoading) return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 bg-slate-200 rounded-lg" />)}
    </div>
  )

  const successCount = runs?.filter(r => r.status === 'success').length ?? 0
  const partialCount = runs?.filter(r => r.status === 'partial').length ?? 0
  const failedCount = runs?.filter(r => r.status === 'error').length ?? 0
  const totalRecords = runs?.reduce((sum, r) => sum + r.recordsInserted, 0) ?? 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-slate-900 font-semibold text-lg">Sync Logs</h2>
        <p className="text-slate-500 text-sm">Cron execution history and data synchronization status</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-slate-500 text-xs font-medium">Total Runs</p>
          <p className="text-slate-900 text-2xl font-bold mt-2">{runs?.length ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <p className="text-slate-500 text-xs font-medium">Successful</p>
          </div>
          <p className="text-green-600 text-2xl font-bold mt-2">{successCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <p className="text-slate-500 text-xs font-medium">Partial</p>
          </div>
          <p className="text-amber-600 text-2xl font-bold mt-2">{partialCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-red-600" />
            <p className="text-slate-500 text-xs font-medium">Failed</p>
          </div>
          <p className="text-red-600 text-2xl font-bold mt-2">{failedCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-slate-500 text-xs font-medium">Total Records</p>
          <p className="text-slate-900 text-2xl font-bold mt-2">{totalRecords.toLocaleString()}</p>
        </div>
      </div>

      {/* Sync runs table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Recent Sync Runs</h3>
        <DataTable
          data={runs as unknown as Record<string, unknown>[]}
          columns={syncColumns as Column<Record<string, unknown>>[]}
          filename="sync-logs"
        />
      </div>
    </div>
  )
}
