import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import { Phone, CheckCircle, Percent, Clock, TrendingUp, AlertCircle } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import {
  fetchQueuePerformanceLatest,
  fetchQueuePerformanceHistory,
  transformQueuePerformanceToIntervals,
  transformQueuePerformanceHistoryToIntervals,
  type IntervalBucketRow,
} from '../../lib/reports-api'
import { formatNumber, formatPercent, formatDuration } from '../../lib/utils'

const intervalColumns: Column<IntervalBucketRow>[] = [
  { key: 'time', label: 'Interval', sortable: true },
  {
    key: 'offered',
    label: 'Offered',
    sortable: true,
    align: 'right',
    render: (v: unknown) => formatNumber(v as number),
  },
  {
    key: 'answered',
    label: 'Answered',
    sortable: true,
    align: 'right',
    render: (v: unknown) => formatNumber(v as number),
  },
  {
    key: 'abandoned',
    label: 'Abandoned',
    sortable: true,
    align: 'right',
    render: (v: unknown) => (
      <span className="text-red-600">{formatNumber(v as number)}</span>
    ),
  },
  {
    key: 'sla',
    label: 'SLA %',
    sortable: true,
    align: 'right',
    render: (v: unknown) => {
      const n = v as number
      return (
        <span
          className={`font-medium ${
            n >= 85 ? 'text-green-600' : n >= 75 ? 'text-amber-600' : 'text-red-600'
          }`}
        >
          {formatPercent(n)}
        </span>
      )
    },
  },
  { key: 'avgWait', label: 'Avg Wait', sortable: true, align: 'right' },
  { key: 'avgHandle', label: 'Avg Handle', sortable: true, align: 'right' },
]

export default function IntervalReports() {
  const { activeTenantId, activeTenantSlug } = useAuth()
  const { getToken } = useClerkAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('yesterday')

  const isMultiDay = dateRange === 'last_7_days' || dateRange === 'last_30_days'

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', 'interval', activeTenantId, dateRange],
    queryFn: async () => {
      if (!activeTenantId) throw new Error('No tenant selected')
      if (!activeTenantSlug) throw new Error('No tenant slug available')

      if (isMultiDay) {
        const days = dateRange === 'last_7_days' ? 7 : 30
        const to = new Date()
        const from = new Date()
        from.setDate(from.getDate() - days)

        const { reports } = await fetchQueuePerformanceHistory(getToken, {
          tenantSlug: activeTenantSlug,
          from: from.toISOString(),
          to: to.toISOString(),
          limit: days,
        })

        if (reports.length === 0) {
          const { report } = await fetchQueuePerformanceLatest(getToken, activeTenantSlug)
          return transformQueuePerformanceToIntervals(report)
        }

        return transformQueuePerformanceHistoryToIntervals(reports)
      }

      // yesterday / today — single snapshot → hourly buckets
      const { report } = await fetchQueuePerformanceLatest(getToken, activeTenantSlug)
      return transformQueuePerformanceToIntervals(report)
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
              No queue performance reports found for this tenant. Run a sync to generate reports.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const { buckets, kpi, viewMode } = data
  const intervalLabel = viewMode === 'hourly' ? 'Hourly Interval Breakdown' : 'Daily Breakdown'
  const chartLabel =
    viewMode === 'hourly'
      ? 'Offered & Answered per Hour'
      : 'Offered & Answered per Day'

  return (
    <div className="space-y-6">
      <Header dateRange={dateRange} onDateChange={setDateRange} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard title="Total Offered" value={formatNumber(kpi.offered)} icon={Phone} color="blue" />
        <StatsCard title="Total Answered" value={formatNumber(kpi.answered)} icon={CheckCircle} color="green" />
        <StatsCard title="Answer Rate" value={formatPercent(kpi.answerRate)} icon={Percent} color="cyan" />
        <StatsCard
          title="SLA %"
          value={formatPercent(kpi.sla)}
          icon={TrendingUp}
          color={kpi.sla >= 85 ? 'green' : 'amber'}
        />
        <StatsCard title="AHT" value={formatDuration(kpi.aht)} icon={Clock} color="purple" />
      </div>

      {/* Interval chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">{chartLabel}</h3>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={buckets}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              angle={buckets.length > 16 ? -45 : 0}
              textAnchor={buckets.length > 16 ? 'end' : 'middle'}
              height={buckets.length > 16 ? 60 : 30}
            />
            <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 100]}
              unit="%"
              tick={{ fontSize: 11, fill: '#94a3b8' }}
            />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
              formatter={(v: unknown, name: string) =>
                name === 'SLA %' ? [`${v}%`, name] : [formatNumber(v as number), name]
              }
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="left" dataKey="offered" name="Offered" fill="#bfdbfe" radius={[2, 2, 0, 0]} />
            <Bar yAxisId="left" dataKey="answered" name="Answered" fill="#3b82f6" radius={[2, 2, 0, 0]} />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="sla"
              name="SLA %"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Interval table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">
          {intervalLabel} ({buckets.length})
        </h3>
        <DataTable
          data={buckets as unknown as Record<string, unknown>[]}
          columns={intervalColumns as Column<Record<string, unknown>>[]}
          filename="interval-reports"
          searchable={false}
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
        <h2 className="text-slate-900 font-semibold text-lg">Interval Reports</h2>
        <p className="text-slate-500 text-sm">
          Queue performance in hourly buckets (single day) or daily totals (multi-day)
        </p>
      </div>
      <DateRangePicker value={dateRange} onChange={onDateChange} />
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 bg-slate-200 rounded-xl" />
        ))}
      </div>
      <div className="h-72 bg-slate-200 rounded-xl" />
      <div className="h-64 bg-slate-200 rounded-xl" />
    </div>
  )
}
