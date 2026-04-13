import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  CheckCircle,
  AlertCircle,
  XCircle,
  Clock,
  ChevronDown,
  ChevronRight,
  Activity,
  Database,
  Timer,
  RefreshCw,
} from 'lucide-react'
import {
  fetchSyncLogs,
  fetchSyncLogStats,
  fetchSyncLogDetail,
  type SyncRun,
  type SyncRunSource,
  type SyncRunReport,
  type CronRunStatus,
} from '../../lib/admin-api'
import { formatDateTime } from '../../lib/utils'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtDuration(ms: number | null): string {
  if (ms == null) return '—'
  if (ms < 1000) return `${ms}ms`
  const s = Math.floor(ms / 1000)
  if (s < 60) return `${s}s`
  return `${Math.floor(s / 60)}m ${s % 60}s`
}

function fmtDurationFromDates(startedAt: string, endedAt: string | null): string {
  if (!endedAt) return '—'
  return fmtDuration(new Date(endedAt).getTime() - new Date(startedAt).getTime())
}

// ─── Badges ──────────────────────────────────────────────────────────────────

const SOURCE_LABELS: Record<SyncRunSource, string> = {
  midnight_cron:  'Midnight Cron',
  scheduled_cron: 'Scheduled',
  manual_cron:    'Manual',
  api_ingest:     'API Ingest',
  api_sync:       'API Sync',
}

const SOURCE_COLORS: Record<SyncRunSource, string> = {
  midnight_cron:  'bg-purple-100 text-purple-700 border-purple-200',
  scheduled_cron: 'bg-blue-100 text-blue-700 border-blue-200',
  manual_cron:    'bg-indigo-100 text-indigo-700 border-indigo-200',
  api_ingest:     'bg-teal-100 text-teal-700 border-teal-200',
  api_sync:       'bg-cyan-100 text-cyan-700 border-cyan-200',
}

function SourceBadge({ source }: { source: SyncRunSource }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${SOURCE_COLORS[source] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
      {SOURCE_LABELS[source] ?? source}
    </span>
  )
}

const STATUS_CONFIG: Record<CronRunStatus, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
  success: { label: 'Success', icon: <CheckCircle className="w-3.5 h-3.5" />, color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
  partial: { label: 'Partial',  icon: <AlertCircle className="w-3.5 h-3.5" />, color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  error:   { label: 'Error',    icon: <XCircle     className="w-3.5 h-3.5" />, color: 'text-red-700',   bg: 'bg-red-50 border-red-200'     },
  running: { label: 'Running',  icon: <Clock       className="w-3.5 h-3.5" />, color: 'text-blue-700',  bg: 'bg-blue-50 border-blue-200'   },
}

function StatusBadge({ status }: { status: CronRunStatus }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border ${cfg.color} ${cfg.bg}`}>
      {cfg.icon} {cfg.label}
    </span>
  )
}

const REPORT_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  ingested:          { label: 'Ingested',          color: 'text-green-700 bg-green-50 border-green-200' },
  duplicate_skipped: { label: 'Duplicate Skipped', color: 'text-slate-600 bg-slate-100 border-slate-200' },
  skipped:           { label: 'Skipped',           color: 'text-slate-500 bg-slate-50 border-slate-200'  },
  failed:            { label: 'Failed',            color: 'text-red-700 bg-red-50 border-red-200'        },
}

function ReportStatusBadge({ status }: { status: string }) {
  const cfg = REPORT_STATUS_CONFIG[status] ?? { label: status, color: 'text-slate-600 bg-slate-100 border-slate-200' }
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium border ${cfg.color}`}>
      {cfg.label}
    </span>
  )
}

// ─── Expandable row detail ────────────────────────────────────────────────────

function RunDetailPanel({ runId, getToken }: { runId: string; getToken: () => Promise<string | null> }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'sync-log-detail', runId],
    queryFn: () => fetchSyncLogDetail(getToken, runId),
    staleTime: 10_000,
  })

  if (isLoading) {
    return (
      <div className="px-6 py-4 bg-slate-50 border-t border-slate-100">
        <div className="space-y-2 animate-pulse">
          {[1, 2, 3].map(i => <div key={i} className="h-8 bg-slate-200 rounded" />)}
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="px-6 py-3 bg-red-50 border-t border-red-100 text-red-600 text-sm">
        Failed to load run detail.
      </div>
    )
  }

  const { reports } = data

  return (
    <div className="border-t border-slate-100 bg-slate-50">
      <div className="px-6 py-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
          Per-Report Breakdown ({reports.length})
        </p>
        <div className="space-y-1.5">
          {reports.map((report: SyncRunReport) => (
            <div
              key={report.id}
              className="flex items-center gap-3 bg-white rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <span className="font-mono text-xs text-slate-700 min-w-[180px]">{report.reportKey}</span>
              <ReportStatusBadge status={report.status} />
              <span className="text-slate-400 text-xs">{fmtDuration(report.durationMs)}</span>
              {report.errorMessage && (
                <span className="text-red-600 text-xs truncate max-w-sm" title={report.errorMessage}>
                  {report.errorMessage}
                </span>
              )}
              {report.snapshotId && (
                <span className="text-slate-400 text-xs ml-auto font-mono">snap:{report.snapshotId.slice(0, 8)}</span>
              )}
            </div>
          ))}
          {reports.length === 0 && (
            <p className="text-slate-400 text-sm italic">No per-report records yet.</p>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Run row ─────────────────────────────────────────────────────────────────

function RunRow({ run, getToken }: { run: SyncRun; getToken: () => Promise<string | null> }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <tr
        className="border-b border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer"
        onClick={() => setExpanded(v => !v)}
      >
        <td className="px-4 py-3 w-8">
          <button className="text-slate-400 hover:text-slate-600">
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </td>
        <td className="px-3 py-3 text-sm font-medium text-slate-800">{run.tenantName}</td>
        <td className="px-3 py-3"><SourceBadge source={run.source} /></td>
        <td className="px-3 py-3">
          <div className="flex flex-wrap gap-1">
            {run.reportKeys.map(k => (
              <span key={k} className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                {k}
              </span>
            ))}
          </div>
        </td>
        <td className="px-3 py-3 text-sm text-slate-600 whitespace-nowrap">{formatDateTime(run.startedAt)}</td>
        <td className="px-3 py-3 text-sm text-slate-500 whitespace-nowrap">
          {run.endedAt ? formatDateTime(run.endedAt) : <span className="text-blue-500 text-xs animate-pulse">Running…</span>}
        </td>
        <td className="px-3 py-3 text-sm text-slate-500 tabular-nums">
          {run.durationMs != null ? fmtDuration(run.durationMs) : fmtDurationFromDates(run.startedAt, run.endedAt)}
        </td>
        <td className="px-3 py-3"><StatusBadge status={run.status} /></td>
        <td className="px-3 py-3 text-sm text-slate-700 tabular-nums text-right">
          <span className="text-green-700">{run.ingestedCount}</span>
          {' / '}
          <span className="text-slate-500">{run.skippedCount}</span>
          {' / '}
          <span className="text-red-600">{run.failedCount}</span>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={9} className="p-0">
            <RunDetailPanel runId={run.id} getToken={getToken} />
          </td>
        </tr>
      )}
    </>
  )
}

// ─── Filter bar ──────────────────────────────────────────────────────────────

const ALL_SOURCES: { value: SyncRunSource; label: string }[] = [
  { value: 'midnight_cron',  label: 'Midnight Cron'  },
  { value: 'scheduled_cron', label: 'Scheduled Cron' },
  { value: 'manual_cron',    label: 'Manual Cron'    },
  { value: 'api_ingest',     label: 'API Ingest'     },
  { value: 'api_sync',       label: 'API Sync'       },
]

const ALL_STATUSES: { value: CronRunStatus; label: string }[] = [
  { value: 'running', label: 'Running' },
  { value: 'success', label: 'Success' },
  { value: 'partial', label: 'Partial' },
  { value: 'error',   label: 'Error'   },
]

interface Filters {
  source: SyncRunSource | ''
  status: CronRunStatus | ''
  from: string
  to: string
  limit: number
}

// ─── Main page ───────────────────────────────────────────────────────────────

export default function SyncLogsPage() {
  const { getToken } = useClerkAuth()
  const [filters, setFilters] = useState<Filters>({ source: '', status: '', from: '', to: '', limit: 50 })
  const [offset, setOffset] = useState(0)

  const queryOpts = {
    source:  filters.source  || undefined,
    status:  filters.status  || undefined,
    from:    filters.from    || undefined,
    to:      filters.to      || undefined,
    limit:   filters.limit,
    offset,
  }

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'sync-logs', queryOpts],
    queryFn: () => fetchSyncLogs(getToken, queryOpts),
    refetchInterval: (query) => {
      const runs = query.state.data?.runs ?? []
      return runs.some(r => r.status === 'running') ? 5_000 : 30_000
    },
  })

  const { data: stats } = useQuery({
    queryKey: ['admin', 'sync-logs-stats', { source: queryOpts.source, from: queryOpts.from, to: queryOpts.to }],
    queryFn: () => fetchSyncLogStats(getToken, { source: queryOpts.source, from: queryOpts.from, to: queryOpts.to }),
    staleTime: 30_000,
  })

  const runs = data?.runs ?? []
  const total = data?.total ?? 0
  const hasRunning = runs.some(r => r.status === 'running')

  function applyFilter(patch: Partial<Filters>) {
    setFilters(prev => ({ ...prev, ...patch }))
    setOffset(0)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Sync Logs</h2>
          <p className="text-slate-500 text-sm">All data synchronisation events across every source</p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-slate-400" />
            <p className="text-slate-500 text-xs font-medium">Total Runs</p>
          </div>
          <p className="text-slate-900 text-2xl font-bold">{stats?.totalRuns.toLocaleString() ?? '—'}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <p className="text-slate-500 text-xs font-medium">Success</p>
          </div>
          <p className="text-green-600 text-2xl font-bold">{stats?.byStatus.success.toLocaleString() ?? '—'}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            <p className="text-slate-500 text-xs font-medium">Partial</p>
          </div>
          <p className="text-amber-600 text-2xl font-bold">{stats?.byStatus.partial.toLocaleString() ?? '—'}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <XCircle className="w-4 h-4 text-red-500" />
            <p className="text-slate-500 text-xs font-medium">Errors</p>
          </div>
          <p className="text-red-600 text-2xl font-bold">{stats?.byStatus.error.toLocaleString() ?? '—'}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Database className="w-4 h-4 text-slate-400" />
            <p className="text-slate-500 text-xs font-medium">Ingested</p>
          </div>
          <p className="text-slate-900 text-2xl font-bold">{stats?.totalIngested.toLocaleString() ?? '—'}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Timer className="w-4 h-4 text-slate-400" />
            <p className="text-slate-500 text-xs font-medium">Avg Duration</p>
          </div>
          <p className="text-slate-900 text-2xl font-bold">{stats ? fmtDuration(stats.avgDurationMs) : '—'}</p>
        </div>
      </div>

      {/* Live indicator */}
      {hasRunning && (
        <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-blue-700 text-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
          </span>
          {runs.filter(r => r.status === 'running').length} sync{runs.filter(r => r.status === 'running').length > 1 ? 's' : ''} in progress — auto-refreshing every 5s
        </div>
      )}

      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-4 py-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-500">Source</label>
            <select
              value={filters.source}
              onChange={e => applyFilter({ source: e.target.value as SyncRunSource | '' })}
              className="h-9 pl-3 pr-8 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All sources</option>
              {ALL_SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-500">Status</label>
            <select
              value={filters.status}
              onChange={e => applyFilter({ status: e.target.value as CronRunStatus | '' })}
              className="h-9 pl-3 pr-8 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All statuses</option>
              {ALL_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-500">From</label>
            <input
              type="date"
              value={filters.from}
              onChange={e => applyFilter({ from: e.target.value })}
              className="h-9 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-500">To</label>
            <input
              type="date"
              value={filters.to}
              onChange={e => applyFilter({ to: e.target.value })}
              className="h-9 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-500">Per page</label>
            <select
              value={filters.limit}
              onChange={e => applyFilter({ limit: Number(e.target.value) })}
              className="h-9 pl-3 pr-8 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
          </div>
          {(filters.source || filters.status || filters.from || filters.to) && (
            <button
              onClick={() => { setFilters({ source: '', status: '', from: '', to: '', limit: filters.limit }); setOffset(0) }}
              className="h-9 px-3 text-sm text-slate-500 hover:text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Clear filters
            </button>
          )}
          <div className="ml-auto text-xs text-slate-400 self-end pb-2">
            {total.toLocaleString()} total run{total !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {isError ? (
          <div className="p-10 text-center">
            <XCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
            <p className="text-red-600 font-medium">Failed to load sync logs</p>
          </div>
        ) : isLoading ? (
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-12 px-4 flex items-center gap-4 animate-pulse">
                <div className="w-4 h-4 bg-slate-200 rounded" />
                <div className="w-24 h-4 bg-slate-200 rounded" />
                <div className="w-20 h-5 bg-slate-200 rounded" />
                <div className="flex-1 h-4 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        ) : runs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Activity className="w-8 h-8 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No sync runs found</p>
            <p className="text-sm mt-1">Try adjusting the filters or waiting for a sync to run.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-2.5 w-8" />
                  <th className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Tenant</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Source</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Reports</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Started</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Ended</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Duration</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                  <th className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide text-right">In / Skip / Fail</th>
                </tr>
              </thead>
              <tbody>
                {runs.map(run => (
                  <RunRow key={run.id} run={run} getToken={getToken} />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!isLoading && !isError && total > filters.limit && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-sm text-slate-500">
              Showing {offset + 1}–{Math.min(offset + filters.limit, total)} of {total.toLocaleString()}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setOffset(o => Math.max(0, o - filters.limit))}
                disabled={offset === 0}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                Previous
              </button>
              <button
                onClick={() => setOffset(o => o + filters.limit)}
                disabled={offset + filters.limit >= total}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
