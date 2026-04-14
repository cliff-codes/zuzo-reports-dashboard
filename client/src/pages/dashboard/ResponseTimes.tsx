import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Timer, Users, MessageSquare, AlertCircle, Clock } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import {
  fetchResponseTimesLatest,
  fetchResponseTimesHistory,
  transformResponseTimesPayload,
  transformResponseTimesHistory,
  type ResponseTimeDeptRow,
} from '../../lib/reports-api'

const deptColumns: Column<ResponseTimeDeptRow>[] = [
  { key: 'department', label: 'Department', sortable: true },
  {
    key: 'chats',
    label: 'Chat',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="font-medium text-cyan-700">{v as string}</span>,
  },
  { key: 'emails', label: 'Email', sortable: true, align: 'right' },
  { key: 'whatsapp', label: 'WhatsApp', sortable: true, align: 'right' },
  { key: 'sms', label: 'SMS', sortable: true, align: 'right' },
  { key: 'social', label: 'Social', sortable: true, align: 'right' },
  {
    key: 'waitForAgent',
    label: 'Wait for Agent',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="text-amber-600">{v as string}</span>,
  },
]

export default function ResponseTimes() {
  const { activeTenantId, activeTenantSlug } = useAuth()
  const { getToken } = useClerkAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')

  const needsHistory = dateRange === 'last_7_days' || dateRange === 'last_30_days'

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', 'response-times', activeTenantId, dateRange],
    queryFn: async () => {
      if (!activeTenantId) throw new Error('No tenant selected')
      if (!activeTenantSlug) throw new Error('No tenant slug available')

      if (needsHistory) {
        const days = dateRange === 'last_7_days' ? 7 : 30
        const to = new Date()
        const from = new Date()
        from.setDate(from.getDate() - days)

        const { reports } = await fetchResponseTimesHistory(getToken, {
          tenantSlug: activeTenantSlug,
          from: from.toISOString(),
          to: to.toISOString(),
          limit: days,
        })

        if (reports.length === 0) {
          const { report } = await fetchResponseTimesLatest(getToken, activeTenantSlug)
          return transformResponseTimesPayload(report)
        }

        return transformResponseTimesHistory(reports)
      }

      const { report } = await fetchResponseTimesLatest(getToken, activeTenantSlug)
      return transformResponseTimesPayload(report)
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
              No response times reports found for this tenant. Run a sync to generate reports.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const { departments, kpi } = data

  // Only departments with at least one non-zero channel for the chart
  const chartDepts = departments
    .filter(d => d.chatsRaw > 0 || d.waitForAgentRaw > 0)
    .slice(0, 12)

  return (
    <div className="space-y-6">
      <Header dateRange={dateRange} onDateChange={setDateRange} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Avg Reply Time" value={kpi.avgReplyTime} icon={Timer} color="blue" />
        <StatsCard title="Avg Wait for Agent" value={kpi.avgWaitForAgent} icon={Clock} color="amber" />
        <StatsCard title="Avg Wait for Customer" value={kpi.avgWaitForCustomer} icon={MessageSquare} color="purple" />
        <StatsCard title="Active Departments" value={kpi.activeDepts} icon={Users} color="cyan" />
      </div>

      {/* Dept response time chart */}
      {chartDepts.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">
            Avg Chat Response Time by Department (seconds)
          </h3>
          <ResponsiveContainer width="100%" height={Math.max(220, chartDepts.length * 38)}>
            <BarChart data={chartDepts} layout="vertical" margin={{ left: 8, right: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                unit="s"
              />
              <YAxis
                dataKey="department"
                type="category"
                width={200}
                tick={{ fontSize: 11, fill: '#64748b' }}
                interval={0}
              />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                formatter={(v: unknown, name: string) => [`${v}s`, name]}
              />
              <Bar dataKey="chatsRaw" name="Avg Chat Reply" fill="#06b6d4" radius={[0, 3, 3, 0]} />
              <Bar dataKey="waitForAgentRaw" name="Wait for Agent" fill="#f59e0b" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Department breakdown table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">
          Department Breakdown ({departments.length})
        </h3>
        <DataTable
          data={departments as unknown as Record<string, unknown>[]}
          columns={deptColumns as Column<Record<string, unknown>>[]}
          filename="response-times"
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
        <h2 className="text-slate-900 font-semibold text-lg">Response Times</h2>
        <p className="text-slate-500 text-sm">Per-channel and per-department average response times</p>
      </div>
      <DateRangePicker value={dateRange} onChange={onDateChange} />
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 bg-slate-200 rounded-xl" />
        ))}
      </div>
      <div className="h-72 bg-slate-200 rounded-xl" />
      <div className="h-64 bg-slate-200 rounded-xl" />
    </div>
  )
}
