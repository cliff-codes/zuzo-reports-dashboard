import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ComposedChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, BarChart,
} from 'recharts'
import { Ticket, CheckSquare, Clock, Phone } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import { fetchProductivity, type ProductivityAgentRow } from '../../lib/dummy-data'
import { formatNumber } from '../../lib/utils'

const prodColumns: Column<ProductivityAgentRow>[] = [
  { key: 'agent', label: 'Agent', sortable: true },
  { key: 'ticketsOpened', label: 'Opened', sortable: true, align: 'right', render: v => formatNumber(v as number) },
  { key: 'ticketsSolved', label: 'Solved', sortable: true, align: 'right', render: v => (
    <span className="text-green-600 font-medium">{formatNumber(v as number)}</span>
  )},
  { key: 'avgTalkTime', label: 'Avg Talk', sortable: true, align: 'right' },
  { key: 'avgWrapTime', label: 'Avg Wrap', sortable: true, align: 'right' },
  { key: 'outboundCalls', label: 'Outbound Calls', sortable: true, align: 'right', render: v => formatNumber(v as number) },
]

export default function ProductivitySummary() {
  const { activeTenantId } = useAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')

  const { data, isLoading } = useQuery({
    queryKey: ['/api/productivity', activeTenantId, dateRange],
    queryFn: () => fetchProductivity(activeTenantId ?? 1),
  })

  if (isLoading) return <LoadingState />

  const { daily, agents, kpi } = data!
  const displayDays = dateRange === 'last_7_days' ? daily.slice(-7) : daily

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Productivity Summary</h2>
          <p className="text-slate-500 text-sm">Ticket handling and outbound call activity</p>
        </div>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard title="Tickets Opened" value={formatNumber(kpi.ticketsOpened)} icon={Ticket} color="blue" trend={5} />
        <StatsCard title="Tickets Solved" value={formatNumber(kpi.ticketsSolved)} icon={CheckSquare} color="green" trend={8} />
        <StatsCard title="Avg Talk Time" value={kpi.avgTalkTime} icon={Clock} color="purple" trend={-2} />
        <StatsCard title="Avg Wrap Time" value={kpi.avgWrapTime} icon={Clock} color="amber" trend={-4} />
        <StatsCard title="Outbound Calls" value={formatNumber(kpi.outboundCalls)} icon={Phone} color="cyan" trend={12} />
      </div>

      {/* Chart 1: Tickets opened vs solved */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Tickets Opened vs Solved Over Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={displayDays}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="left" dataKey="ticketsOpened" name="Opened" fill="#bfdbfe" radius={[2, 2, 0, 0]} />
            <Bar yAxisId="right" dataKey="ticketsSolved" name="Solved" fill="#22c55e" radius={[2, 2, 0, 0]} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Chart 2: Outbound calls */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Outbound Call Volume</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={displayDays}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
            <Bar dataKey="outboundCalls" name="Outbound Calls" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Agent productivity table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Agent Productivity Breakdown</h3>
        <DataTable data={agents as unknown as Record<string, unknown>[]} columns={prodColumns as Column<Record<string, unknown>>[]} filename="productivity" />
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
