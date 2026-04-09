import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, BarChart, PieChart, Pie, Cell,
} from 'recharts'
import { Phone, CheckCircle, Percent, Clock, TrendingUp } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import { fetchQueuePerformance, type QueueRow } from '../../lib/dummy-data'
import { formatNumber, formatPercent, formatDuration } from '../../lib/utils'

const VOICE_COLOR = '#3b82f6'
const CHAT_COLOR = '#8b5cf6'

const queueColumns: Column<QueueRow>[] = [
  { key: 'queue', label: 'Queue', sortable: true },
  { key: 'offered', label: 'Offered', sortable: true, align: 'right', render: v => formatNumber(v as number) },
  { key: 'answered', label: 'Answered', sortable: true, align: 'right', render: v => formatNumber(v as number) },
  { key: 'abandoned', label: 'Abandoned', sortable: true, align: 'right', render: v => (
    <span className="text-red-600">{formatNumber(v as number)}</span>
  )},
  { key: 'sla', label: 'SLA %', sortable: true, align: 'right', render: v => (
    <span className={`font-medium ${(v as number) >= 85 ? 'text-green-600' : (v as number) >= 75 ? 'text-amber-600' : 'text-red-600'}`}>
      {formatPercent(v as number)}
    </span>
  )},
  { key: 'avgWait', label: 'Avg Wait', sortable: true, align: 'right' },
  { key: 'avgHandle', label: 'Avg Handle', sortable: true, align: 'right' },
]

export default function QueuePerformance() {
  const { activeTenantId } = useAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')

  const { data, isLoading } = useQuery({
    queryKey: ['/api/queue-performance', activeTenantId, dateRange],
    queryFn: () => fetchQueuePerformance(activeTenantId ?? 1),
  })

  if (isLoading) return <LoadingState />

  const { daily, intraday, queues, voicePct, webchatPct, kpi } = data!
  const displayDays = dateRange === 'last_7_days' ? daily.slice(-7) : dateRange === 'yesterday' ? daily.slice(-1) : dateRange === 'today' ? daily.slice(-1) : daily

  const channelData = [
    { name: 'Voice', value: voicePct, color: VOICE_COLOR },
    { name: 'Webchat', value: webchatPct, color: CHAT_COLOR },
  ]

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
          <h3 className="text-slate-800 font-semibold text-sm mb-4">Intra-Day Interaction Volume (30-min)</h3>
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
        <DataTable data={queues as unknown as Record<string, unknown>[]} columns={queueColumns as Column<Record<string, unknown>>[]} filename="queue-performance" />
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
