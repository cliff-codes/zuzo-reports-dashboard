import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Ticket, BookOpen, CheckSquare, Clock } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import { fetchCases, type CaseRow } from '../../lib/dummy-data'
import { formatNumber } from '../../lib/utils'
import { cn } from '../../lib/utils'

const STATUS_COLORS: Record<string, string> = {
  Open: 'bg-blue-100 text-blue-700',
  Resolved: 'bg-green-100 text-green-700',
  Pending: 'bg-amber-100 text-amber-700',
}

const caseColumns: Column<CaseRow>[] = [
  { key: 'id', label: 'Case ID', sortable: true },
  { key: 'dateCreated', label: 'Date Created', sortable: true },
  { key: 'subject', label: 'Subject', sortable: true },
  { key: 'status', label: 'Status', sortable: true, render: v => (
    <span className={cn('inline-flex px-2 py-0.5 rounded-full text-xs font-medium', STATUS_COLORS[v as string] ?? '')}>{v as string}</span>
  )},
  { key: 'resolutionTime', label: 'Resolution Time', sortable: true, align: 'right' },
  { key: 'firstResponseTime', label: 'First Response', sortable: true, align: 'right' },
  { key: 'assignedAgent', label: 'Agent', sortable: true },
]

export default function Cases() {
  const { activeTenantId } = useAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days')
  const [statusFilter, setStatusFilter] = useState('All')

  const { data, isLoading } = useQuery({
    queryKey: ['/api/cases', activeTenantId, dateRange],
    queryFn: () => fetchCases(activeTenantId ?? 1),
  })

  if (isLoading) return <LoadingState />

  const { cases, daily, kpi } = data!
  const filteredCases = statusFilter === 'All' ? cases : cases.filter(c => c.status === statusFilter)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Cases</h2>
          <p className="text-slate-500 text-sm">Support ticket volumes and resolution performance</p>
        </div>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard title="Total Tickets" value={formatNumber(kpi.total)} icon={Ticket} color="blue" trend={4} />
        <StatsCard title="Open" value={formatNumber(kpi.open)} icon={BookOpen} color="amber" />
        <StatsCard title="Resolved" value={formatNumber(kpi.resolved)} icon={CheckSquare} color="green" trend={8} />
        <StatsCard title="Avg Resolution" value={`${kpi.avgResolutionHrs}h`} icon={Clock} color="purple" trend={-5} />
        <StatsCard title="Avg First Response" value={`${kpi.avgFirstResponseHrs}h`} icon={Clock} color="cyan" trend={-10} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Ticket volume */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">Ticket Volume Over Time</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="volume" name="Tickets" fill="#3b82f6" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Resolution trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">Avg Resolution Time (hours)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Line type="monotone" dataKey="avgResolution" name="Avg Resolution (hrs)" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3, fill: '#8b5cf6' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Status filter + table */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-slate-800 font-semibold text-sm">Case List ({filteredCases.length})</h3>
          <div className="flex items-center gap-1">
            {['All', 'Open', 'Pending', 'Resolved'].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${statusFilter === s ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <DataTable
          data={filteredCases as unknown as Record<string, unknown>[]}
          columns={caseColumns as Column<Record<string, unknown>>[]}
          filename="cases"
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
      <div className="grid grid-cols-2 gap-4">
        <div className="h-64 bg-slate-200 rounded-xl" />
        <div className="h-64 bg-slate-200 rounded-xl" />
      </div>
    </div>
  )
}
