import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts'
import { Ticket, CheckSquare, Clock, AlertCircle, Zap, XCircle } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import {
  fetchCaseSummaryLatest,
  fetchCaseSummaryHistory,
  transformCaseSummaryPayload,
  transformCaseSummaryHistory,
  type CaseCategoryRow,
} from '../../lib/reports-api'
import { formatNumber, cn } from '../../lib/utils'

// Consistent colours for known statuses
const STATUS_COLORS: Record<string, string> = {
  Open: '#3b82f6',
  Closed: '#22c55e',
  'In Progress': '#f59e0b',
}
function statusColor(s: string): string {
  return STATUS_COLORS[s] ?? '#94a3b8'
}

const categoryColumns: Column<CaseCategoryRow>[] = [
  { key: 'category', label: 'Category', sortable: true },
  {
    key: 'total',
    label: 'Total',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="font-semibold">{formatNumber(v as number)}</span>,
  },
  {
    key: 'open',
    label: 'Open',
    sortable: true,
    align: 'right',
    render: (v: unknown) => (
      <span className="text-blue-600 font-medium">{formatNumber(v as number)}</span>
    ),
  },
  {
    key: 'closed',
    label: 'Closed',
    sortable: true,
    align: 'right',
    render: (v: unknown) => (
      <span className="text-green-600 font-medium">{formatNumber(v as number)}</span>
    ),
  },
  {
    key: 'other',
    label: 'Other',
    sortable: true,
    align: 'right',
    render: (v: unknown) => (
      <span className="text-slate-500">{formatNumber(v as number)}</span>
    ),
  },
  { key: 'avgResolutionDays', label: 'Avg Resolution', sortable: true, align: 'right' },
]

// Map a DateRangeOption to an absolute [from, to] window.
function resolveDateRange(range: DateRangeOption): { from: Date; to: Date } {
  const to = new Date()
  const from = new Date()
  if (range === 'today') {
    from.setHours(0, 0, 0, 0)
  } else if (range === 'yesterday') {
    from.setDate(from.getDate() - 1)
    from.setHours(0, 0, 0, 0)
    to.setDate(to.getDate() - 1)
    to.setHours(23, 59, 59, 999)
  } else if (range === 'last_7_days') {
    from.setDate(from.getDate() - 7)
  } else if (range === 'last_30_days') {
    from.setDate(from.getDate() - 30)
  } else {
    // fallback: 2-year lookback to catch all wide-range syncs
    from.setFullYear(from.getFullYear() - 2)
  }
  return { from, to }
}

export default function Cases() {
  const { activeTenantId, activeTenantSlug } = useAuth()
  const { getToken } = useClerkAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', 'case-summary', activeTenantId, dateRange],
    queryFn: async () => {
      if (!activeTenantId) throw new Error('No tenant selected')
      if (!activeTenantSlug) throw new Error('No tenant slug available')

      const { from, to } = resolveDateRange(dateRange)

      // Fetch all snapshots whose period overlaps the requested window.
      // transformCaseSummaryHistory skips zero-count snapshots and prefers
      // the snapshot whose period aligns closest to the requested range.
      const { reports } = await fetchCaseSummaryHistory(getToken, {
        tenantSlug: activeTenantSlug,
        from: from.toISOString(),
        to: to.toISOString(),
        limit: 50,
      })

      if (reports.length === 0) {
        const { report } = await fetchCaseSummaryLatest(getToken, activeTenantSlug)
        return transformCaseSummaryPayload(report)
      }

      return transformCaseSummaryHistory(reports, from, to)
    },
    enabled: !!activeTenantId && !!activeTenantSlug,
    staleTime: 5 * 60 * 1000,
  })

  if (isLoading) return <LoadingState />

  if (error) {
    return (
      <div className="space-y-6">
        <Header dateRange={dateRange} onDateChange={setDateRange} />
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-red-900 font-medium">Failed to load report</p>
            <p className="text-red-700 text-sm mt-1">{(error as Error).message}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <Header dateRange={dateRange} onDateChange={setDateRange} />
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-900 font-medium">No data available</p>
            <p className="text-amber-700 text-sm mt-1">
              No case summary reports found for this tenant. Run a sync to generate reports.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const { categories, statusDist, kpi } = data

  // Top categories for bar chart (max 10)
  const chartCategories = categories.slice(0, 10)

  // Status distribution total for percentage bar
  const statusTotal = statusDist.reduce((s, d) => s + d.count, 0)

  return (
    <div className="space-y-6">
      <Header dateRange={dateRange} onDateChange={setDateRange} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard title="Total Cases" value={formatNumber(kpi.total)} icon={Ticket} color="blue" />
        <StatsCard title="Open" value={formatNumber(kpi.open)} icon={XCircle} color="amber" />
        <StatsCard title="Closed" value={formatNumber(kpi.closed)} icon={CheckSquare} color="green" />
        <StatsCard title="Solved" value={formatNumber(kpi.solved)} icon={CheckSquare} color="cyan" />
        <StatsCard
          title="Avg Resolution"
          value={kpi.avgResolutionDays > 0 ? `${kpi.avgResolutionDays}d` : '—'}
          icon={Clock}
          color="purple"
        />
        <StatsCard
          title="First Response"
          value={kpi.avgFirstResponseMin > 0 ? `${kpi.avgFirstResponseMin}m` : '—'}
          icon={Zap}
          color="green"
        />
      </div>

      {/* Status distribution bar */}
      {statusTotal > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-3">Status Distribution</h3>
          <div className="flex h-5 rounded-full overflow-hidden gap-px">
            {statusDist.map(d => (
              <div
                key={d.status}
                style={{
                  width: `${(d.count / statusTotal) * 100}%`,
                  backgroundColor: statusColor(d.status),
                }}
                title={`${d.status}: ${formatNumber(d.count)}`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
            {statusDist.map(d => (
              <span key={d.status} className="flex items-center gap-1.5 text-xs text-slate-600">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: statusColor(d.status) }}
                />
                {d.status} ({formatNumber(d.count)} · {Math.round((d.count / statusTotal) * 100)}%)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Top categories bar chart */}
      {chartCategories.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">Cases by Category (Top 10)</h3>
          <ResponsiveContainer width="100%" height={Math.max(220, chartCategories.length * 36)}>
            <BarChart data={chartCategories} layout="vertical" margin={{ left: 8, right: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis
                dataKey="category"
                type="category"
                width={180}
                tick={{ fontSize: 11, fill: '#64748b' }}
                interval={0}
              />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                formatter={(v: unknown, name: string) => [formatNumber(v as number), name]}
              />
              <Bar dataKey="open" name="Open" stackId="a" fill="#3b82f6" />
              <Bar dataKey="closed" name="Closed" stackId="a" fill="#22c55e" />
              <Bar dataKey="other" name="Other" stackId="a" fill="#94a3b8" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Full category table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">
          Category Breakdown ({categories.length})
        </h3>
        <DataTable
          data={categories}
          columns={categoryColumns}
          filename="cases"
        />
      </div>
    </div>
  )
}

function Header({
  dateRange,
  onDateChange,
}: {
  dateRange: DateRangeOption
  onDateChange: (v: DateRangeOption) => void
}) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-slate-900 font-semibold text-lg">Cases</h2>
        <p className="text-slate-500 text-sm">Support ticket volumes and resolution performance</p>
      </div>
      <DateRangePicker value={dateRange} onChange={onDateChange} />
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 bg-slate-200 rounded-xl" />
        ))}
      </div>
      <div className="h-8 bg-slate-200 rounded-xl" />
      <div className="h-72 bg-slate-200 rounded-xl" />
      <div className="h-64 bg-slate-200 rounded-xl" />
    </div>
  )
}
