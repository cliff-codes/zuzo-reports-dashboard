import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  ComposedChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, BarChart,
} from 'recharts'
import { Phone, ArrowDownLeft, ArrowUpRight, Clock, Users, AlertCircle } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import {
  fetchProductivityLatest,
  fetchProductivityHistory,
  transformSummaryProductivityPayload,
  transformSummaryProductivityHistory,
  type ProductivityDispositionRow,
} from '../../lib/reports-api'
import { formatNumber } from '../../lib/utils'

const dispositionColumns: Column<ProductivityDispositionRow>[] = [
  { key: 'category', label: 'Category', sortable: true },
  { key: 'count', label: 'Total Count', sortable: true, align: 'right', render: v => formatNumber(v as number) },
  { key: 'uniqueContacts', label: 'Unique Contacts', sortable: true, align: 'right', render: v => formatNumber(v as number) },
  { key: 'avgHandleTime', label: 'Avg Handle Time', sortable: true, align: 'right' },
  { key: 'calls', label: 'Calls', sortable: true, align: 'right', render: v => formatNumber(v as number) },
  { key: 'emails', label: 'Emails', sortable: true, align: 'right', render: v => formatNumber(v as number) },
  { key: 'chats', label: 'Chats', sortable: true, align: 'right', render: v => formatNumber(v as number) },
]

export default function ProductivitySummary() {
  const { activeTenantId, activeTenantSlug } = useAuth()
  const { getToken } = useClerkAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')

  const needsHistory = dateRange === 'last_7_days' || dateRange === 'last_30_days'

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', 'productivity-summary', activeTenantId, dateRange],
    queryFn: async () => {
      if (!activeTenantId) throw new Error('No tenant selected')
      if (!activeTenantSlug) throw new Error('No tenant slug available')

      if (needsHistory) {
        const days = dateRange === 'last_7_days' ? 7 : 30
        const to = new Date()
        const from = new Date()
        from.setDate(from.getDate() - days)

        const { reports } = await fetchProductivityHistory(getToken, {
          tenantSlug: activeTenantSlug,
          from: from.toISOString(),
          to: to.toISOString(),
          limit: days,
        })

        if (reports.length === 0) {
          const { report } = await fetchProductivityLatest(getToken, activeTenantSlug)
          return transformSummaryProductivityPayload(report)
        }

        return transformSummaryProductivityHistory(reports)
      }

      const { report } = await fetchProductivityLatest(getToken, activeTenantSlug)
      return transformSummaryProductivityPayload(report)
    },
    enabled: !!activeTenantId && !!activeTenantSlug,
    staleTime: 5 * 60 * 1000,
  })

  // Compute derived values safely (must be before early returns to maintain hook order)
  const daily = data?.daily ?? []
  const dispositions = data?.dispositions ?? []
  const kpi = data?.kpi

  const displayDays = useMemo(() => {
    if (dateRange === 'last_7_days') return daily.slice(-7)
    return daily
  }, [daily, dateRange])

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
              No productivity reports found for this tenant. Run a sync to generate reports.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // After the !data check, kpi is guaranteed to exist
  const { kpi: kpiData } = data

  return (
    <div className="space-y-6">
      <Header dateRange={dateRange} onDateChange={setDateRange} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard title="Total Calls" value={formatNumber(kpiData.totalCalls)} icon={Phone} color="blue" />
        <StatsCard title="Inbound" value={formatNumber(kpiData.inboundCalls)} icon={ArrowDownLeft} color="green" />
        <StatsCard title="Outbound" value={formatNumber(kpiData.outboundCalls)} icon={ArrowUpRight} color="cyan" />
        <StatsCard title="Queue Answered" value={formatNumber(kpiData.queueAnswered)} icon={Users} color="purple" />
        <StatsCard title="Abandoned" value={formatNumber(kpiData.abandoned)} icon={AlertCircle} color="amber" />
        <StatsCard title="Avg Handle" value={kpiData.avgHandleTime} icon={Clock} color="red" />
      </div>

      {/* Chart 1: Call volume over time */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Call Volume Over Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={displayDays}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="left" dataKey="inboundCalls" name="Inbound" fill="#3b82f6" radius={[2, 2, 0, 0]} />
            <Bar yAxisId="right" dataKey="outboundCalls" name="Outbound" fill="#22c55e" radius={[2, 2, 0, 0]} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Chart 2: Total calls */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-4">Total Call Volume</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={displayDays}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
            <Bar dataKey="totalCalls" name="Total Calls" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Disposition breakdown table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Interaction Categories</h3>
        <DataTable data={dispositions} columns={dispositionColumns} filename="productivity" />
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
        <h2 className="text-slate-900 font-semibold text-lg">Productivity Summary</h2>
        <p className="text-slate-500 text-sm">Call disposition and interaction category breakdown</p>
      </div>
      <DateRangePicker value={dateRange} onChange={onDateChange} />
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
