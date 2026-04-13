import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import {
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { MessageSquare, Star, ThumbsUp, ThumbsDown, AlertCircle } from 'lucide-react'
import StatsCard from '../../components/shared/StatsCard'
import DataTable, { type Column } from '../../components/shared/DataTable'
import DateRangePicker, { type DateRangeOption } from '../../components/shared/DateRangePicker'
import { useAuth } from '../../context/AuthContext'
import {
  fetchConversationHistoryLatest,
  fetchConversationHistoryHistory,
  transformConversationHistoryPayload,
  transformConversationHistoryHistory,
  type ConversationRow,
} from '../../lib/reports-api'
import { formatNumber, formatPercent, formatDateTime } from '../../lib/utils'
import { cn } from '../../lib/utils'

const SENTIMENT_COLORS: Record<string, string> = { Positive: '#22c55e', Neutral: '#f59e0b', Negative: '#ef4444' }

const convColumns: Column<ConversationRow>[] = [
  { key: 'id', label: 'ID', sortable: true },
  { key: 'dateTime', label: 'Date / Time', sortable: true, render: v => formatDateTime(v as string) },
  { key: 'agent', label: 'Agent', sortable: true },
  { key: 'channel', label: 'Channel', sortable: true, render: v => (
    <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">{v as string}</span>
  )},
  { key: 'duration', label: 'Duration', sortable: true, align: 'right' },
  { key: 'sentiment', label: 'Sentiment', sortable: true, render: v => {
    const colors: Record<string, string> = { Positive: 'bg-green-100 text-green-700', Neutral: 'bg-amber-100 text-amber-700', Negative: 'bg-red-100 text-red-700' }
    return <span className={cn('inline-flex px-2 py-0.5 rounded-full text-xs font-medium', colors[v as string] ?? '')}>{v as string}</span>
  }},
  { key: 'csat', label: 'CSAT', sortable: true, align: 'right', render: v => (
    <div className="flex items-center justify-end gap-1">
      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
      <span>{(v as number).toFixed(1)}</span>
    </div>
  )},
  { key: 'aiSummary', label: 'AI Summary', render: v => (
    <span className="text-slate-500 text-xs truncate max-w-xs block" title={v as string}>{v as string}</span>
  )},
]

export default function Conversations() {
  const { activeTenantId, activeTenantSlug } = useAuth()
  const { getToken } = useClerkAuth()
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_7_days')
  const [channelFilter, setChannelFilter] = useState('All')
  const [sentimentFilter, setSentimentFilter] = useState('All')

  const needsHistory = dateRange === 'last_7_days' || dateRange === 'last_30_days'

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', 'conversation-history', activeTenantId, dateRange],
    queryFn: async () => {
      if (!activeTenantId) throw new Error('No tenant selected')
      if (!activeTenantSlug) throw new Error('No tenant slug available')

      if (needsHistory) {
        const days = dateRange === 'last_7_days' ? 7 : 30
        const to = new Date()
        const from = new Date()
        from.setDate(from.getDate() - days)

        const { reports } = await fetchConversationHistoryHistory(getToken, {
          tenantSlug: activeTenantSlug,
          from: from.toISOString(),
          to: to.toISOString(),
          limit: days,
        })

        if (reports.length === 0) {
          const { report } = await fetchConversationHistoryLatest(getToken, activeTenantSlug)
          return transformConversationHistoryPayload(report)
        }

        return transformConversationHistoryHistory(reports)
      }

      const { report } = await fetchConversationHistoryLatest(getToken, activeTenantSlug)
      return transformConversationHistoryPayload(report)
    },
    enabled: !!activeTenantId && !!activeTenantSlug,
    staleTime: 5 * 60 * 1000,
  })

  // Compute derived values safely (must be before early returns to maintain hook order)
  const conversations = data?.conversations ?? []
  const daily = data?.daily ?? []
  const sentimentDist = data?.sentimentDist ?? []
  const kpi = data?.kpi

  const filteredConvs = useMemo(() => {
    return conversations.filter((c: ConversationRow) => {
      if (channelFilter !== 'All' && c.channel !== channelFilter) return false
      if (sentimentFilter !== 'All' && c.sentiment !== sentimentFilter) return false
      return true
    })
  }, [conversations, channelFilter, sentimentFilter])

  const channels = useMemo(() => {
    return ['All', ...Array.from(new Set(conversations.map((c: ConversationRow) => c.channel)))]
  }, [conversations])

  const sentiments = ['All', 'Positive', 'Neutral', 'Negative']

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
              No conversation history reports found for this tenant. Run a sync to generate reports.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // After the !data check, kpi is guaranteed to exist
  const kpiData = kpi!

  return (
    <div className="space-y-6">
      <Header dateRange={dateRange} onDateChange={setDateRange} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Conversations" value={formatNumber(kpiData.total)} icon={MessageSquare} color="blue" />
        <StatsCard title="Avg CSAT" value={`${kpiData.avgCsat.toFixed(1)} / 5`} icon={Star} color="amber" />
        <StatsCard title="Positive Sentiment" value={formatPercent(kpiData.positivePct)} icon={ThumbsUp} color="green" />
        <StatsCard title="Negative Sentiment" value={formatPercent(kpiData.negativePct)} icon={ThumbsDown} color="red" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sentiment donut */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">Sentiment Distribution</h3>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="50%" height={180}>
              <PieChart>
                <Pie data={sentimentDist} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" paddingAngle={3}>
                  {sentimentDist.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3">
              {sentimentDist.map((d: { name: string; value: number; color: string }) => (
                <div key={d.name} className="flex items-center justify-between gap-6">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ background: d.color }} />
                    <span className="text-slate-600 text-sm">{d.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-900 font-semibold text-sm">{formatNumber(d.value)}</span>
                    <span className="text-slate-400 text-xs ml-1">({formatPercent((d.value / kpiData.total) * 100, 0)})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CSAT trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-slate-800 font-semibold text-sm mb-4">CSAT Trend</h3>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis domain={[3, 5]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Line type="monotone" dataKey="avgCsat" name="Avg CSAT" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3, fill: '#f59e0b' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-slate-500 text-sm">Filter:</span>
        <div className="flex items-center gap-1">
          <span className="text-xs text-slate-500 mr-1">Channel:</span>
          {channels.map((c: string) => (
            <button
              key={c}
              onClick={() => setChannelFilter(c)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${channelFilter === c ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs text-slate-500 mr-1">Sentiment:</span>
          {sentiments.map((s: string) => (
            <button
              key={s}
              onClick={() => setSentimentFilter(s)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${sentimentFilter === s ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation log */}
      <div>
        <h3 className="text-slate-800 font-semibold text-sm mb-3">Conversation Log ({filteredConvs.length})</h3>
        <DataTable
          data={filteredConvs}
          columns={convColumns}
          filename="conversations"
          pageSize={8}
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
        <h2 className="text-slate-900 font-semibold text-lg">Conversations</h2>
        <p className="text-slate-500 text-sm">Interaction logs with AI summary and sentiment analysis</p>
      </div>
      <DateRangePicker value={dateRange} onChange={onDateChange} />
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="h-56 bg-slate-200 rounded-xl" />
        <div className="h-56 bg-slate-200 rounded-xl" />
      </div>
    </div>
  )
}
