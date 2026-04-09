import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ScatterChart, Scatter, ZAxis, Cell,
} from 'recharts'
import { Tag, Hash, PhoneCall, UserX } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import { fetchDispositions } from '../../lib/dummy-data'
import { formatNumber } from '../../lib/utils'

const BUBBLE_COLORS = ['#3b82f6', '#8b5cf6', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#84cc16']

interface MatrixRow {
  category: string
  [k: string]: string | number
}

export default function Dispositions() {
  const { activeTenantId } = useAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_7_days')

  const { data, isLoading } = useQuery({
    queryKey: ['/api/dispositions', activeTenantId, dateRange],
    queryFn: () => fetchDispositions(activeTenantId ?? 1),
  })

  if (isLoading) return <LoadingState />

  const { bubbles, inboundCategories, retailerInbound, dayMatrix, kpi } = data!

  const matrixKeys = dayMatrix.length > 0
    ? Object.keys(dayMatrix[0]).filter(k => k !== 'category')
    : []

  const matrixColumns: Column<MatrixRow>[] = [
    { key: 'category', label: 'Date', sortable: true },
    ...matrixKeys.map(k => ({
      key: k as keyof MatrixRow,
      label: k,
      sortable: true,
      align: 'right' as const,
      render: (v: MatrixRow[keyof MatrixRow]) => String(v),
    })),
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Dispositions</h2>
          <p className="text-slate-500 text-sm">Outcome categorisation and call disposition analytics</p>
        </div>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Dispositions" value={formatNumber(kpi.total)} icon={Tag} color="blue" trend={3} />
        <StatsCard title="Top Category" value={kpi.topCategory} icon={Hash} color="purple" />
        <StatsCard title="Callbacks" value={formatNumber(kpi.callbacks)} icon={PhoneCall} color="amber" trend={-5} />
        <StatsCard title="DNC" value={formatNumber(kpi.dnc)} icon={UserX} color="red" trend={2} />
      </div>

      {/* Chart 1: Bubble/Scatter word cloud */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-slate-800 font-semibold text-sm mb-2">Disposition Word Cloud (weighted by count)</h3>
        <p className="text-slate-400 text-xs mb-4">Bubble size represents volume</p>
        <ResponsiveContainer width="100%" height={260}>
          <ScatterChart>
            <XAxis type="number" dataKey="x" hide />
            <YAxis type="number" dataKey="y" hide />
            <ZAxis type="number" dataKey="value" range={[600, 4000]} />
            <Tooltip cursor={false} content={({ payload }) => {
              if (!payload?.length) return null
              const d = payload[0].payload as { name: string; value: number }
              return (
                <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 shadow text-xs">
                  <p className="font-semibold">{d.name}</p>
                  <p className="text-slate-500">{formatNumber(d.value)} calls</p>
                </div>
              )
            }} />
            <Scatter data={bubbles}>
              {bubbles.map((_, i) => <Cell key={i} fill={BUBBLE_COLORS[i % BUBBLE_COLORS.length]} fillOpacity={0.8} />)}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
        {/* Legend */}
        <div className="flex flex-wrap gap-2 mt-2">
          {bubbles.map((b, i) => (
            <div key={b.name} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: BUBBLE_COLORS[i % BUBBLE_COLORS.length] }} />
              <span className="text-xs text-slate-600">{b.name} ({formatNumber(b.value)})</span>
            </div>
          ))}
        </div>
      </div>

      {/* Chart 2 + 3 side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Inbound top categories */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">Inbound Top Query Categories</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={inboundCategories} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" name="Volume" fill="#8b5cf6" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Retailer inbound/outbound */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">Retailer Inbound / Outbound</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={retailerInbound}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="inbound" name="Inbound" fill="#3b82f6" radius={[2, 2, 0, 0]} />
              <Bar dataKey="outbound" name="Outbound" fill="#f59e0b" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Disposition by day matrix */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Disposition-by-Day Breakdown</h3>
        <DataTable
          data={dayMatrix as unknown as Record<string, unknown>[]}
          columns={matrixColumns as Column<Record<string, unknown>>[]}
          filename="dispositions"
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
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
      </div>
      <div className="h-72 bg-slate-200 rounded-xl" />
    </div>
  )
}
