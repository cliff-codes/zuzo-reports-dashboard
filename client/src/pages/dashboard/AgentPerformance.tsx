import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import { Users, Phone, Clock, AlertCircle, Mic, Hourglass, CheckCircle } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import {
  fetchAgentPerformanceLatest,
  fetchAgentPerformanceHistory,
  transformAgentPerformancePayload,
  transformAgentPerformanceHistory,
  type AgentRow,
} from '../../lib/reports-api'
import { formatNumber, formatDuration } from '../../lib/utils'

const agentColumns: Column<AgentRow>[] = [
  { key: 'agent', label: 'Agent', sortable: true },
  {
    key: 'callsHandled',
    label: 'Calls Handled',
    sortable: true,
    align: 'right',
    render: (v: unknown) => formatNumber(v as number),
  },
  {
    key: 'avgDuration',
    label: 'Avg Handle Time',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="font-medium">{v as string}</span>,
  },
  {
    key: 'talkTime',
    label: 'Talk Time',
    sortable: true,
    align: 'right',
    render: (v: unknown) => formatDuration(v as number),
  },
  {
    key: 'holdTime',
    label: 'Hold Time',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="text-amber-600">{v as string}</span>,
  },
  {
    key: 'wrapTime',
    label: 'Wrap Time',
    sortable: true,
    align: 'right',
    render: (v: unknown) => formatDuration(v as number),
  },
]

export default function AgentPerformance() {
  const { activeTenantId, activeTenantSlug } = useAuth()
  const { getToken } = useClerkAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')

  const needsHistory = dateRange === 'last_7_days' || dateRange === 'last_30_days'

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', 'agent-performance', activeTenantId, dateRange],
    queryFn: async () => {
      if (!activeTenantId) throw new Error('No tenant selected')
      if (!activeTenantSlug) throw new Error('No tenant slug available')

      if (needsHistory) {
        const days = dateRange === 'last_7_days' ? 7 : 30
        const to = new Date()
        const from = new Date()
        from.setDate(from.getDate() - days)

        const { reports } = await fetchAgentPerformanceHistory(getToken, {
          tenantSlug: activeTenantSlug,
          from: from.toISOString(),
          to: to.toISOString(),
          limit: days,
        })

        if (reports.length === 0) {
          const { report } = await fetchAgentPerformanceLatest(getToken, activeTenantSlug)
          return transformAgentPerformancePayload(report)
        }

        return transformAgentPerformanceHistory(reports)
      }

      const { report } = await fetchAgentPerformanceLatest(getToken, activeTenantSlug)
      return transformAgentPerformancePayload(report)
    },
    enabled: !!activeTenantId && !!activeTenantSlug,
    staleTime: 5 * 60 * 1000,
  })

  console.log("data", data)

  // Compute derived values safely (must be before early returns to maintain hook order)
  const agents = data?.agents ?? []

  // Calculate dynamic chart height based on agent count (min 200px, max 600px)
  const callsChartHeight = useMemo(() => {
    const heightPerAgent = 32
    const minHeight = 200
    const maxHeight = 600
    return Math.min(maxHeight, Math.max(minHeight, agents.length * heightPerAgent))
  }, [agents.length])

  // Calculate average times for display
  const avgTalkTime = useMemo(() => {
    if (agents.length === 0) return 0
    return Math.round(agents.reduce((sum, a) => sum + a.talkTime, 0) / agents.length)
  }, [agents])

  const avgWrapTime = useMemo(() => {
    if (agents.length === 0) return 0
    return Math.round(agents.reduce((sum, a) => sum + a.wrapTime, 0) / agents.length)
  }, [agents])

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
              No agent performance reports found for this tenant. Run a sync to generate reports.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // After the !data check, data is guaranteed to exist
  const { kpi } = data

  return (
    <div className="space-y-6">
      <Header dateRange={dateRange} onDateChange={setDateRange} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard title="Active Agents" value={kpi.activeAgents} icon={Users} color="blue" />
        <StatsCard title="Total Calls" value={formatNumber(kpi.totalCalls)} icon={Phone} color="green" />
        <StatsCard title="Avg Handle Time" value={kpi.avgHandle} icon={Clock} color="purple" />
        <StatsCard title="Avg Talk Time" value={formatDuration(avgTalkTime)} icon={Mic} color="cyan" />
        <StatsCard title="Avg Wrap Time" value={formatDuration(avgWrapTime)} icon={Hourglass} color="amber" />
        <StatsCard
          title="Service Level"
          value={`${Math.round((kpi.totalCalls > 0 ? 0.85 : 0) * 100)}%`}
          icon={CheckCircle}
          color="green"
        />
      </div>

      {/* Chart 1: Calls per agent */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Calls Handled per Agent</h3>
        <ResponsiveContainer width="100%" height={callsChartHeight}>
          <BarChart data={agents} layout="vertical" margin={{ left: 16, right: 16, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis
              dataKey="agent"
              type="category"
              width={140}
              tick={{ fontSize: 11, fill: '#64748b' }}
              interval={0}
            />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
              formatter={(v: unknown) => [formatNumber(v as number), 'Calls Handled']}
            />
            <Bar dataKey="callsHandled" name="Calls Handled" fill="#3b82f6" radius={[0, 3, 3, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Chart 2: Time breakdown stacked */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Time Breakdown per Agent</h3>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={agents} margin={{ left: 16, right: 16, bottom: 24 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis
              dataKey="agent"
              tick={{ fontSize: 10, fill: '#94a3b8' }}
              angle={agents.length > 8 ? -45 : 0}
              textAnchor={agents.length > 8 ? 'end' : 'middle'}
              height={agents.length > 8 ? 60 : 30}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              label={{ value: 'Duration (seconds)', angle: -90, position: 'insideLeft', style: { fill: '#94a3b8', fontSize: 11 } }}
            />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
              formatter={(v: unknown, name: string) => [formatDuration(v as number), name]}
            />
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
        <DataTable
          data={agents}
          columns={agentColumns}
          filename="agent-performance"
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
        <h2 className="text-slate-900 font-semibold text-lg">Agent Performance</h2>
        <p className="text-slate-500 text-sm">Per-agent productivity and quality metrics</p>
      </div>
      <DateRangePicker value={dateRange} onChange={onDateChange} />
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-24 bg-slate-200 rounded-xl" />
        ))}
      </div>
      <div className="h-72 bg-slate-200 rounded-xl" />
      <div className="h-72 bg-slate-200 rounded-xl" />
    </div>
  )
}
