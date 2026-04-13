import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, BarChart, PieChart, Pie, Cell,
} from 'recharts'
import { Phone, CheckCircle, Percent, Clock, TrendingUp, AlertCircle } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import {
  fetchQueuePerformanceLatest,
  fetchQueuePerformanceHistory,
  transformQueuePerformancePayload,
  transformQueuePerformanceHistory,
  type QueueRow,
} from '../../lib/reports-api'
import { formatNumber, formatPercent, formatDuration } from '../../lib/utils'

const VOICE_COLOR = '#3b82f6'
const CHAT_COLOR = '#8b5cf6'

const queueColumns: Column<QueueRow>[] = [
  { key: 'queue', label: 'Queue', sortable: true },
  { key: 'offered', label: 'Offered', sortable: true, align: 'right', render: (v: unknown) => formatNumber(v as number) },
  { key: 'answered', label: 'Answered', sortable: true, align: 'right', render: (v: unknown) => formatNumber(v as number) },
  { key: 'abandoned', label: 'Abandoned', sortable: true, align: 'right', render: (v: unknown) => (
    <span className="text-red-600">{formatNumber(v as number)}</span>
  )},
  { key: 'sla', label: 'SLA %', sortable: true, align: 'right', render: (v: unknown) => (
    <span className={`font-medium ${(v as number) >= 85 ? 'text-green-600' : (v as number) >= 75 ? 'text-amber-600' : 'text-red-600'}`}>
      {formatPercent(v as number)}
    </span>
  )},
  { key: 'avgWait', label: 'Avg Wait', sortable: true, align: 'right' },
  { key: 'avgHandle', label: 'Avg Handle', sortable: true, align: 'right' },
]

export default function QueuePerformance() {
  const { activeTenantId, activeTenantSlug } = useAuth()
  const { getToken } = useClerkAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')

  // Determine if we need historical data based on date range
  const needsHistory = dateRange === 'last_7_days' || dateRange === 'last_30_days'

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', 'queue-performance', activeTenantId, dateRange],
    queryFn: async () => {
      if (!activeTenantId) throw new Error('No tenant selected')
      if (!activeTenantSlug) throw new Error('No tenant slug available')

      console.log("Fetching queue performance for tenant:", activeTenantId, activeTenantSlug)

      // For history view, we need to fetch multiple snapshots
      if (needsHistory) {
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
        console.log("Queue performance history:", reports)

        if (reports.length === 0) {
          // Fallback to latest if no history
          const { report } = await fetchQueuePerformanceLatest(getToken, activeTenantSlug)
          return transformQueuePerformancePayload(report)
        }

        return transformQueuePerformanceHistory(reports)
      }

      // Single snapshot view (today/yesterday)
      const { report } = await fetchQueuePerformanceLatest(getToken, activeTenantSlug)
      return transformQueuePerformancePayload(report)
    },
    enabled: !!activeTenantId && !!activeTenantSlug,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  const displayDays = useMemo(() => {
    if (!data) return []
    const { daily } = data
    if (dateRange === 'last_7_days') return daily.slice(-7)
    if (dateRange === 'yesterday' || dateRange === 'today') return daily.slice(-1)
    return daily
  }, [data, dateRange])

  const channelData = useMemo(() => {
    if (!data) return []
    return [
      { name: 'Voice', value: data.voicePct, color: VOICE_COLOR },
      { name: 'Webchat', value: data.webchatPct, color: CHAT_COLOR },
    ]
  }, [data])

  if (isLoading) return <LoadingState />

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-900 font-semibold text-lg">Queue Performance</h2>
            <p className="text-slate-500 text-sm">Inbound call queue analytics</p>
          </div>
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>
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
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-900 font-semibold text-lg">Queue Performance</h2>
            <p className="text-slate-500 text-sm">Inbound call queue analytics</p>
          </div>
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>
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

  const { intraday, queues, kpi } = data

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Queue Performance</h2>
          <p className="text-slate-500 text-sm">Inbound call queue analytics</p>
        </div>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard title="Offered" value={formatNumber(kpi.offered)} icon={Phone} color="blue" trend={4} />
        <StatsCard title="Answered" value={formatNumber(kpi.answered)} icon={CheckCircle} color="green" trend={3} />
        <StatsCard title="Answer Rate" value={formatPercent(kpi.answerRate)} icon={Percent} color="cyan" trend={1} />
        <StatsCard title="SLA %" value={formatPercent(kpi.sla)} icon={TrendingUp} color={kpi.sla >= 85 ? 'green' : 'amber'} trend={-2} />
        <StatsCard title="AHT" value={formatDuration(kpi.aht)} icon={Clock} color="purple" trend={-5} trendLabel="avg handle time" />
      </div>

      {/* Chart 1: Daily bar + line */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Daily Call Volume & Performance</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={displayDays}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis yAxisId="right" orientation="right" domain={[60, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} unit="%" />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="left" dataKey="offered" name="Offered" fill="#bfdbfe" radius={[2, 2, 0, 0]} />
            <Bar yAxisId="left" dataKey="answered" name="Answered" fill="#3b82f6" radius={[2, 2, 0, 0]} />
            <Line yAxisId="right" type="monotone" dataKey="answerRate" name="Answer Rate %" stroke="#22c55e" dot={false} strokeWidth={2} />
            <Line yAxisId="right" type="monotone" dataKey="sla" name="SLA %" stroke="#f59e0b" dot={false} strokeWidth={2} strokeDasharray="4 2" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Chart 2 + 3 side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Intra-day */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">Intra-Day Interaction Volume (15-min)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={intraday}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="offered" name="Offered" fill="#bfdbfe" radius={[2, 2, 0, 0]} />
              <Bar dataKey="answered" name="Answered" fill="#3b82f6" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Channel split */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">Channel Split</h3>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={channelData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} dataKey="value" paddingAngle={3}>
                {channelData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 space-y-2">
            {channelData.map(d => (
              <div key={d.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                  <span className="text-slate-600">{d.name}</span>
                </div>
                <span className="font-semibold text-slate-800">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Queue breakdown table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Queue Breakdown</h3>
        <DataTable data={queues} columns={queueColumns} filename="queue-performance" />
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
      </div>
      <div className="h-72 bg-slate-200 rounded-xl" />
    </div>
  )
}
