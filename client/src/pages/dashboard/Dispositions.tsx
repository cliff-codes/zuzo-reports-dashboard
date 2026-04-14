import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import { Tag, Hash, PhoneCall, UserX, AlertCircle } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import {
  fetchProductivityLatest,
  fetchProductivityHistory,
  transformDispositionsPayload,
  transformDispositionsHistory,
  type DispositionRow,
} from '../../lib/reports-api'
import { formatNumber } from '../../lib/utils'

const CHANNEL_COLORS: Record<string, string> = {
  calls:    '#3b82f6',
  emails:   '#8b5cf6',
  chats:    '#06b6d4',
  sms:      '#f59e0b',
  whatsapp: '#22c55e',
  social:   '#ec4899',
}

const dispositionColumns: Column<DispositionRow>[] = [
  { key: 'category', label: 'Disposition', sortable: true },
  {
    key: 'count',
    label: 'Total',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="font-semibold">{formatNumber(v as number)}</span>,
  },
  {
    key: 'calls',
    label: 'Calls',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="text-blue-600">{formatNumber(v as number)}</span>,
  },
  {
    key: 'emails',
    label: 'Emails',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="text-violet-600">{formatNumber(v as number)}</span>,
  },
  {
    key: 'chats',
    label: 'Chats',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="text-cyan-600">{formatNumber(v as number)}</span>,
  },
  {
    key: 'sms',
    label: 'SMS',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="text-amber-600">{formatNumber(v as number)}</span>,
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    sortable: true,
    align: 'right',
    render: (v: unknown) => <span className="text-green-600">{formatNumber(v as number)}</span>,
  },
  {
    key: 'callbacks',
    label: 'Callbacks',
    sortable: true,
    align: 'right',
    render: (v: unknown) => formatNumber(v as number),
  },
  {
    key: 'uniqueContacts',
    label: 'Unique Contacts',
    sortable: true,
    align: 'right',
    render: (v: unknown) => formatNumber(v as number),
  },
  { key: 'avgHandleTime', label: 'Avg Handle', sortable: true, align: 'right' },
]

export default function Dispositions() {
  const { activeTenantId, activeTenantSlug } = useAuth()
  const { getToken } = useClerkAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')

  const needsHistory = dateRange === 'last_7_days' || dateRange === 'last_30_days'

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', 'dispositions', activeTenantId, dateRange],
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
          return transformDispositionsPayload(report)
        }

        return transformDispositionsHistory(reports)
      }

      const { report } = await fetchProductivityLatest(getToken, activeTenantSlug)
      return transformDispositionsPayload(report)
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
              No disposition reports found for this tenant. Run a sync to generate reports.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const { dispositions, kpi } = data

  // Top 12 by volume for charts
  const chartData = dispositions.slice(0, 12)

  return (
    <div className="space-y-6">
      <Header dateRange={dateRange} onDateChange={setDateRange} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Dispositions" value={formatNumber(kpi.total)} icon={Tag} color="blue" />
        <StatsCard title="Top Category" value={kpi.topCategory} icon={Hash} color="purple" />
        <StatsCard title="Callbacks" value={formatNumber(kpi.callbacks)} icon={PhoneCall} color="amber" />
        <StatsCard title="DNC" value={formatNumber(kpi.dnc)} icon={UserX} color="red" />
      </div>

      {/* Top dispositions by volume */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">
            Top Dispositions by Volume
          </h3>
          <ResponsiveContainer width="100%" height={Math.max(220, chartData.length * 36)}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis
                dataKey="category"
                type="category"
                width={200}
                tick={{ fontSize: 11, fill: '#64748b' }}
                interval={0}
              />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                formatter={(v: unknown) => [formatNumber(v as number), 'Total']}
              />
              <Bar dataKey="count" name="Total" fill="#8b5cf6" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Channel breakdown per disposition */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">
            Channel Breakdown by Disposition (Top 12)
          </h3>
          <ResponsiveContainer width="100%" height={Math.max(220, chartData.length * 36)}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis
                dataKey="category"
                type="category"
                width={200}
                tick={{ fontSize: 11, fill: '#64748b' }}
                interval={0}
              />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                formatter={(v: unknown, name: string) => [formatNumber(v as number), name]}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {Object.entries(CHANNEL_COLORS).map(([key, color]) => (
                <Bar
                  key={key}
                  dataKey={key}
                  name={key.charAt(0).toUpperCase() + key.slice(1)}
                  stackId="a"
                  fill={color}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Full dispositions table */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">
          All Dispositions ({dispositions.length})
        </h3>
        <DataTable
          data={dispositions as unknown as Record<string, unknown>[]}
          columns={dispositionColumns as Column<Record<string, unknown>>[]}
          filename="dispositions"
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
        <h2 className="text-slate-900 font-semibold text-lg">Dispositions</h2>
        <p className="text-slate-500 text-sm">Outcome categorisation and call disposition analytics</p>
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
      <div className="h-72 bg-slate-200 rounded-xl" />
      <div className="h-64 bg-slate-200 rounded-xl" />
    </div>
  )
}
