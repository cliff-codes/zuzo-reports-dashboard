import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import { Timer, Mail, MessageSquare, Smartphone, Globe, Rss } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import { fetchResponseTimes, type ResponseTimeRow } from '../../lib/dummy-data'
import { formatNumber } from '../../lib/utils'

const CHANNEL_COLORS: Record<string, string> = {
  email: '#3b82f6', whatsapp: '#22c55e', sms: '#f59e0b', social: '#8b5cf6', webchat: '#06b6d4',
}

const channelColumns: Column<ResponseTimeRow>[] = [
  { key: 'channel', label: 'Channel', sortable: true },
  { key: 'avgResponseTime', label: 'Avg Response Time', sortable: true, align: 'right', render: v => (
    <span className="font-semibold text-slate-800">{v as string}</span>
  )},
  { key: 'volume', label: 'Volume', sortable: true, align: 'right', render: v => formatNumber(v as number) },
  { key: 'trend', label: 'Trend', sortable: true, align: 'right', render: v => {
    const n = v as number
    return (
      <span className={`text-xs font-medium ${n > 0 ? 'text-red-600' : 'text-green-600'}`}>
        {n > 0 ? '▲' : '▼'} {Math.abs(n)}%
      </span>
    )
  }},
]

interface MatrixRow { channel: string; [k: string]: string | number }

export default function ResponseTimes() {
  const { activeTenantId } = useAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')

  const { data, isLoading } = useQuery({
    queryKey: ['/api/response-times', activeTenantId, dateRange],
    queryFn: () => fetchResponseTimes(activeTenantId ?? 1),
  })

  if (isLoading) return <LoadingState />

  const { byChannel, daily, matrix, kpi } = data!

  const matrixKeys = matrix.length > 0 ? Object.keys(matrix[0]).filter(k => k !== 'channel') : []
  const matrixColumns: Column<MatrixRow>[] = [
    { key: 'channel', label: 'Channel', sortable: true },
    ...matrixKeys.map(k => ({
      key: k as keyof MatrixRow,
      label: k,
      sortable: false,
      align: 'right' as const,
      render: (v: MatrixRow[keyof MatrixRow]) => String(v),
    })),
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Response Times</h2>
          <p className="text-slate-500 text-sm">Per-channel average response time analytics</p>
        </div>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <StatsCard title="Overall Avg" value={kpi.overall} icon={Timer} color="blue" />
        <StatsCard title="Email" value={kpi.email} icon={Mail} color="purple" trend={-8} />
        <StatsCard title="WhatsApp" value={kpi.whatsapp} icon={MessageSquare} color="green" trend={5} />
        <StatsCard title="SMS" value={kpi.sms} icon={Smartphone} color="amber" trend={-3} />
        <StatsCard title="Social" value={kpi.social} icon={Rss} color="red" trend={12} />
        <StatsCard title="Webchat" value={kpi.webchat} icon={Globe} color="cyan" trend={-2} />
      </div>

      {/* Bar chart over time */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Avg Response Time by Channel (minutes, last 7 days)</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={daily}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} unit="m" />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(v) => [`${v} min`]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {Object.entries(CHANNEL_COLORS).map(([key, color]) => (
              <Bar key={key} dataKey={key} name={key.charAt(0).toUpperCase() + key.slice(1)} fill={color} radius={[2, 2, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Channel summary table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Channel Summary</h3>
        <DataTable
          data={byChannel as unknown as Record<string, unknown>[]}
          columns={channelColumns as Column<Record<string, unknown>>[]}
          filename="response-times-channels"
          searchable={false}
        />
      </div>

      {/* Period matrix */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Channel-by-Period Matrix</h3>
        <DataTable
          data={matrix as unknown as Record<string, unknown>[]}
          columns={matrixColumns as Column<Record<string, unknown>>[]}
          filename="response-times-matrix"
          searchable={false}
          pageSize={10}
        />
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
      </div>
      <div className="h-72 bg-slate-200 rounded-xl" />
    </div>
  )
}
