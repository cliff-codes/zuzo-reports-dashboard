import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import { Phone, CheckCircle, Percent, Clock, TrendingUp } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import { fetchIntervalData, type IntervalBucketRow } from '../../lib/dummy-data'
import { formatNumber, formatPercent, formatDuration } from '../../lib/utils'

const intervalColumns: Column<IntervalBucketRow>[] = [
  { key: 'time', label: 'Interval (Hour)', sortable: true },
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

export default function IntervalReports() {
  const { activeTenantId } = useAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('yesterday')

  const { data, isLoading } = useQuery({
    queryKey: ['/api/interval-reports', activeTenantId, dateRange],
    queryFn: () => fetchIntervalData(activeTenantId ?? 1),
  })

  if (isLoading) return <LoadingState />

  const { buckets, kpi } = data!

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Interval Reports</h2>
          <p className="text-slate-500 text-sm">Queue performance broken into 60-minute buckets</p>
        </div>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard title="Total Offered" value={formatNumber(kpi.offered)} icon={Phone} color="blue" />
        <StatsCard title="Total Answered" value={formatNumber(kpi.answered)} icon={CheckCircle} color="green" trend={2} />
        <StatsCard title="Answer Rate" value={formatPercent(kpi.answerRate)} icon={Percent} color="cyan" trend={1} />
        <StatsCard title="SLA %" value={formatPercent(kpi.sla)} icon={TrendingUp} color={kpi.sla >= 85 ? 'green' : 'amber'} trend={-1} />
        <StatsCard title="AHT" value={formatDuration(kpi.aht)} icon={Clock} color="purple" />
      </div>

      {/* Interval chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Offered &amp; Answered per Hour</h3>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={buckets}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis yAxisId="right" orientation="right" domain={[60, 100]} unit="%" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="left" dataKey="offered" name="Offered" fill="#bfdbfe" radius={[2, 2, 0, 0]} />
            <Bar yAxisId="left" dataKey="answered" name="Answered" fill="#3b82f6" radius={[2, 2, 0, 0]} />
            <Line yAxisId="right" type="monotone" dataKey="sla" name="SLA %" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Interval table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Hourly Interval Breakdown</h3>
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
