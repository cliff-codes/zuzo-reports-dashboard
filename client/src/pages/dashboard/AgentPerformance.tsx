import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import { Users, Phone, Clock, Star, ArrowLeftRight } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import { fetchAgentPerformance, type AgentRow } from '../../lib/dummy-data'
import { formatNumber } from '../../lib/utils'

const agentColumns: Column<AgentRow>[] = [
  { key: 'agent', label: 'Agent', sortable: true },
  { key: 'callsHandled', label: 'Calls Handled', sortable: true, align: 'right', render: v => formatNumber(v as number) },
  { key: 'avgDuration', label: 'Avg Duration', sortable: true, align: 'right' },
  { key: 'holdTime', label: 'Avg Hold', sortable: true, align: 'right' },
  { key: 'csat', label: 'CSAT', sortable: true, align: 'right', render: v => (
    <div className="flex items-center justify-end gap-1">
      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
      <span className={`font-medium ${(v as number) >= 4.5 ? 'text-green-600' : (v as number) >= 4.0 ? 'text-amber-600' : 'text-red-600'}`}>
        {(v as number).toFixed(1)}
      </span>
    </div>
  )},
  { key: 'transfers', label: 'Transfers', sortable: true, align: 'right' },
]

export default function AgentPerformance() {
  const { activeTenantId } = useAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_7_days')

  const { data, isLoading } = useQuery({
    queryKey: ['/api/agent-performance', activeTenantId, dateRange],
    queryFn: () => fetchAgentPerformance(activeTenantId ?? 1),
  })

  if (isLoading) return <LoadingState />

  const { agents, kpi } = data!

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Agent Performance</h2>
          <p className="text-slate-500 text-sm">Per-agent productivity and quality metrics</p>
        </div>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard title="Active Agents" value={kpi.activeAgents} icon={Users} color="blue" />
        <StatsCard title="Total Calls" value={formatNumber(kpi.totalCalls)} icon={Phone} color="green" trend={6} />
        <StatsCard title="Avg Handle Time" value={kpi.avgHandle} icon={Clock} color="purple" trend={-3} />
        <StatsCard title="Avg CSAT" value={`${kpi.avgCsat.toFixed(1)} / 5`} icon={Star} color="amber" trend={2} />
        <StatsCard title="Total Transfers" value={formatNumber(kpi.totalTransfers)} icon={ArrowLeftRight} color="red" trend={-8} />
      </div>

      {/* Chart 1: Calls per agent */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Calls Handled per Agent</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={agents} layout="vertical" margin={{ left: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis dataKey="agent" type="category" width={110} tick={{ fontSize: 11, fill: '#64748b' }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
            <Bar dataKey="callsHandled" name="Calls Handled" fill="#3b82f6" radius={[0, 3, 3, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Chart 2: Time breakdown stacked */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Time Breakdown per Agent (seconds)</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={agents}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="agent" tick={{ fontSize: 10, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="talkTime" name="Talk Time" stackId="a" fill="#3b82f6" />
            <Bar dataKey="holdTimeSec" name="Hold Time" stackId="a" fill="#f59e0b" />
            <Bar dataKey="wrapTime" name="Wrap Time" stackId="a" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Agent table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Agent Detail</h3>
        <DataTable data={agents as unknown as Record<string, unknown>[]} columns={agentColumns as Column<Record<string, unknown>>[]} filename="agent-performance" />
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
