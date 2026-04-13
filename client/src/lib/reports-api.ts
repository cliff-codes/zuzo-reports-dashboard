import { type GetToken, authJsonRequest } from './admin-api'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ReportSnapshot {
  id: string
  tenantSlug: string
  reportTypeKey: string
  reportTypeName: string
  periodStart: string
  periodEnd: string
  source: string
  payload: unknown
  createdAt: string
}

export interface QueuePerformancePayload {
  report: {
    kpi: {
      total: number
      queued: number
      answered: number
      abandoned: number
      avg_handle_time: number | null
      avg_talk_seconds: number | null
      avg_queue_seconds: number | null
      avg_abandon_seconds: number | null
      max_talk_seconds: number | null
      max_queue_seconds: number | null
    }
    breakdown: Array<{
      total: number
      queued: number
      answered: number
      abandoned: number
      histogram_date: string
      histogram_by_minutes: string // "06:00", "06:15", etc.
      sla_percentage: number | null
      avg_handle_time: number | null
      avg_queue_seconds: number | null
    }>
  }
}

// ─── Agent Performance Types ─────────────────────────────────────────────────

/**
 * QContact agent_kpi_productivity payload shape.
 * Stored in DB as: { report: <qcontact_response> }
 * QContact response shape: Array of agent objects with user, talk_time, wrap_time, etc.
 */
export interface AgentPerformancePayload {
  report: Array<{
    user: {
      id: number
      icon: string
      label: string
    }
    answered_calls: number
    talk_time: number      // seconds
    wait_time: number      // seconds
    wrap_time: number      // seconds
    ix_hold_time: number   // seconds (hold time)
    ix_wrap_time: number   // seconds (wrap time)
    avg_ix_hold: number | null
    avg_ix_wrap: number | null
    productivity: number
    days_worked: number
    outbound_calls: number
    csat_scored: number
    csat_satisfied: number
    csat_percentage: number
    answered_per_day: number
    avg_productivity: number
    transferred_calls?: number
    outbound_percentage?: number
    transfer_percentage?: number
    tickets_opened?: number
    tickets_solved?: number
    ticket_resolution?: number
    avg_first_solved?: number | null
    avg_first_response?: number | null
  }>
}

export interface AgentRow {
  agent: string
  callsHandled: number
  avgDuration: string
  talkTime: number      // seconds — used in stacked bar chart
  holdTimeSec: number   // seconds — used in stacked bar chart
  wrapTime: number      // seconds — used in stacked bar chart
  holdTime: string      // formatted — used in table
  [key: string]: string | number // index signature for DataTable
}

export interface AgentPerformanceData {
  agents: AgentRow[]
  kpi: {
    activeAgents: number
    totalCalls: number
    avgHandle: string   // formatted "m:ss"
    aht: number         // seconds, for StatsCard
  }
  meta: {
    snapshotId: string
    periodStart: string
    periodEnd: string
    fetchedAt: string
  }
}

// ─── Productivity Summary Types ──────────────────────────────────────────────

/**
 * QContact summary_productivity payload shape.
 * Stored in DB as: { report: { counts: {...}, durations: {...}, dispositions: [...] } }
 * This endpoint returns DISPOSITION data (call categories), not per-agent data.
 */
export interface SummaryProductivityPayload {
  report: {
    counts: {
      count_total: number
      count_inbound: number
      count_outbound: number
      count_queue: number
      count_abandoned: number
      count_queue_answered: number
      count_outbound_answered: number
      sla_percentage: number
      avg_handle_time: number
    }
    durations: Record<string, number>
    dispositions: Array<{
      id: number
      name: string
      dmc: boolean
      dnc: boolean
      sale: boolean
      presentation: boolean
      count: number
      seconds: number
      count_30: number
      count_60: number
      count_sms: number
      count_chat: number
      count_calls: number
      count_email: number
      count_social: number
      count_answered: number
      count_callback: number
      count_whatsapp: number
      unique_contacts: number
      wrap_seconds: number
      avg_handle_time: number
      count_outside_sla: number
    }>
  }
}

export interface ProductivityDayRow {
  date: string
  label: string
  totalCalls: number
  inboundCalls: number
  outboundCalls: number
}

export interface ProductivityDispositionRow {
  category: string
  count: number
  avgHandleTime: string
  totalSeconds: number
  uniqueContacts: number
  calls: number
  emails: number
  chats: number
  sms: number
  [key: string]: string | number
}

export interface ProductivitySummaryData {
  daily: ProductivityDayRow[]
  dispositions: ProductivityDispositionRow[]
  kpi: {
    totalCalls: number
    inboundCalls: number
    outboundCalls: number
    sla: number
    avgHandleTime: string
    queueAnswered: number
    abandoned: number
  }
  meta: {
    snapshotId: string
    periodStart: string
    periodEnd: string
    fetchedAt: string
  }
}

// ─── Conversation History Types ─────────────────────────────────────────────

/**
 * QContact conversation_history payload shape.
 * Stored in DB as: { report: [...] } where array contains CDR records
 */
export interface ConversationHistoryPayload {
  report: Array<{
    id: number | string
    start_at: string
    end_at?: string | null
    users?: Array<{ id: number; label: string }>
    departments?: string[]
    channel_types?: string[]
    total_talk_time?: number
    total_wrap_time?: number
    duration?: number
    sentiment?: string | null
    csat?: number | null
    ai_summary?: string | null
    contact_methods?: Array<{ label?: string; e164?: string }>
    live?: boolean
    conversation_reference?: string
  }>
}

export interface ConversationRow {
  id: string
  dateTime: string
  agent: string
  channel: string
  duration: string
  sentiment: 'Positive' | 'Neutral' | 'Negative'
  csat: number
  aiSummary: string
  rawSeconds: number
}

export interface ConversationDayRow {
  date: string
  label: string
  total: number
  avgCsat: number
  positive: number
  neutral: number
  negative: number
}

export interface ConversationSentimentItem {
  name: 'Positive' | 'Neutral' | 'Negative'
  value: number
  color: string
}

export interface ConversationHistoryData {
  conversations: ConversationRow[]
  daily: ConversationDayRow[]
  sentimentDist: ConversationSentimentItem[]
  kpi: {
    total: number
    avgCsat: number
    positivePct: number
    negativePct: number
  }
  meta: {
    snapshotId: string
    periodStart: string
    periodEnd: string
    fetchedAt: string
  }
}

export interface QueueDayRow {
  date: string
  label: string
  offered: number
  answered: number
  abandoned: number
  answerRate: number
  sla: number
  avgWaitTime: number
  avgHandleTime: number
}

export interface QueueRow {
  queue: string
  offered: number
  answered: number
  abandoned: number
  sla: number
  avgWait: string
  avgHandle: string
  [key: string]: string | number // Index signature for DataTable compatibility
}

export interface IntervalRow {
  time: string
  offered: number
  answered: number
}

export interface QueuePerformanceData {
  daily: QueueDayRow[]
  intraday: IntervalRow[]
  queues: QueueRow[]
  voicePct: number
  webchatPct: number
  kpi: {
    offered: number
    answered: number
    answerRate: number
    sla: number
    aht: number // average handle time in seconds
  }
  meta: {
    snapshotId: string
    periodStart: string
    periodEnd: string
    fetchedAt: string
  }
}

// ─── API Functions ───────────────────────────────────────────────────────────

/**
 * Fetch the latest queue performance report for the current user's tenant.
 * Super admins can pass a tenantSlug to fetch for a specific tenant.
 */
export async function fetchQueuePerformanceLatest(
  getToken: GetToken,
  tenantSlug?: string,
): Promise<{ report: ReportSnapshot }> {
  const qs = tenantSlug ? `?tenantSlug=${encodeURIComponent(tenantSlug)}` : ''
  return authJsonRequest(getToken, `/api/reports/queue-performance/latest${qs}`)
}

/**
 * Fetch the latest agent KPI productivity report for a tenant.
 */
export async function fetchAgentPerformanceLatest(
  getToken: GetToken,
  tenantSlug?: string,
): Promise<{ report: ReportSnapshot }> {
  const qs = tenantSlug ? `?tenantSlug=${encodeURIComponent(tenantSlug)}` : ''
  return authJsonRequest(getToken, `/api/reports/agent-kpi-productivity/latest${qs}`)
}

/**
 * Fetch historical agent KPI productivity reports.
 */
export async function fetchAgentPerformanceHistory(
  getToken: GetToken,
  opts: {
    tenantSlug?: string
    from?: string
    to?: string
    limit?: number
  } = {},
): Promise<{ reports: ReportSnapshot[] }> {
  const params = new URLSearchParams()
  params.set('reportTypeKey', 'agent-kpi-productivity')
  if (opts.tenantSlug) params.set('tenantSlug', opts.tenantSlug)
  if (opts.from) params.set('from', opts.from)
  if (opts.to) params.set('to', opts.to)
  if (opts.limit) params.set('limit', String(opts.limit))
  return authJsonRequest(getToken, `/api/reports/?${params.toString()}`)
}

/**
 * Fetch the latest summary productivity report for a tenant.
 */
export async function fetchProductivityLatest(
  getToken: GetToken,
  tenantSlug?: string,
): Promise<{ report: ReportSnapshot }> {
  const qs = tenantSlug ? `?tenantSlug=${encodeURIComponent(tenantSlug)}` : ''
  return authJsonRequest(getToken, `/api/reports/summary-productivity/latest${qs}`)
}

/**
 * Fetch historical summary productivity reports.
 */
export async function fetchProductivityHistory(
  getToken: GetToken,
  opts: {
    tenantSlug?: string
    from?: string
    to?: string
    limit?: number
  } = {},
): Promise<{ reports: ReportSnapshot[] }> {
  const params = new URLSearchParams()
  params.set('reportTypeKey', 'summary-productivity')
  if (opts.tenantSlug) params.set('tenantSlug', opts.tenantSlug)
  if (opts.from) params.set('from', opts.from)
  if (opts.to) params.set('to', opts.to)
  if (opts.limit) params.set('limit', String(opts.limit))
  return authJsonRequest(getToken, `/api/reports/?${params.toString()}`)
}

/**
 * Fetch historical queue performance reports.
 */
export async function fetchQueuePerformanceHistory(
  getToken: GetToken,
  opts: {
    tenantSlug?: string
    from?: string // ISO date
    to?: string // ISO date
    limit?: number
  } = {},
): Promise<{ reports: ReportSnapshot[] }> {
  const params = new URLSearchParams()
  params.set('reportTypeKey', 'queue-performance')
  if (opts.tenantSlug) params.set('tenantSlug', opts.tenantSlug)
  if (opts.from) params.set('from', opts.from)
  if (opts.to) params.set('to', opts.to)
  if (opts.limit) params.set('limit', String(opts.limit))

  return authJsonRequest(getToken, `/api/reports/?${params.toString()}`)
}

// ─── Data Transformation ─────────────────────────────────────────────────────

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function shortDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/**
 * Calculate a weighted SLA average from breakdown slots.
 */
function calcWeightedSla(breakdown: QueuePerformancePayload['report']['breakdown']): number {
  let weightedSum = 0
  let totalCalls = 0
  for (const slot of breakdown) {
    if (slot.total > 0 && slot.sla_percentage !== null) {
      weightedSum += slot.sla_percentage * slot.total
      totalCalls += slot.total
    }
  }
  return totalCalls > 0 ? weightedSum / totalCalls : 0
}

/**
 * Transform raw QContact queue performance payload into dashboard format.
 * Payload shape: { report: { kpi: {...}, breakdown: [...] } }
 */
export function transformQueuePerformancePayload(
  snapshot: ReportSnapshot,
): QueuePerformanceData {
  const payload = snapshot.payload as QueuePerformancePayload
  const kpi = payload.report?.kpi
  const breakdown = payload.report?.breakdown ?? []

  const totalOffered = kpi?.total ?? 0
  const totalAnswered = kpi?.answered ?? 0
  const totalAbandoned = kpi?.abandoned ?? 0
  const avgHandleTime = kpi?.avg_handle_time ?? 0
  const avgQueueSeconds = kpi?.avg_queue_seconds ?? 0

  const avgSla = calcWeightedSla(breakdown)
  const answerRate = totalOffered > 0 ? parseFloat(((totalAnswered / totalOffered) * 100).toFixed(1)) : 0

  // Real 15-minute interval data from breakdown
  const intraday: IntervalRow[] = breakdown
    .filter(slot => slot.histogram_by_minutes)
    .map(slot => ({
      time: slot.histogram_by_minutes,
      offered: slot.total,
      answered: slot.answered,
    }))

  const periodStart = new Date(snapshot.periodStart)
  const dateStr = periodStart.toISOString().split('T')[0]

  const daily: QueueDayRow[] = [
    {
      date: dateStr,
      label: shortDate(dateStr),
      offered: totalOffered,
      answered: totalAnswered,
      abandoned: totalAbandoned,
      answerRate,
      sla: parseFloat(avgSla.toFixed(1)),
      avgWaitTime: avgQueueSeconds,
      avgHandleTime,
    },
  ]

  // No per-queue breakdown in this payload — show aggregate as single row
  const queues: QueueRow[] = totalOffered > 0
    ? [
        {
          queue: 'All Queues',
          offered: totalOffered,
          answered: totalAnswered,
          abandoned: totalAbandoned,
          sla: parseFloat(avgSla.toFixed(1)),
          avgWait: formatDuration(avgQueueSeconds),
          avgHandle: formatDuration(avgHandleTime),
        },
      ]
    : []

  return {
    daily,
    intraday,
    queues,
    voicePct: 100,
    webchatPct: 0,
    kpi: {
      offered: totalOffered,
      answered: totalAnswered,
      answerRate,
      sla: parseFloat(avgSla.toFixed(1)),
      aht: Math.round(avgHandleTime),
    },
    meta: {
      snapshotId: snapshot.id,
      periodStart: snapshot.periodStart,
      periodEnd: snapshot.periodEnd,
      fetchedAt: new Date().toISOString(),
    },
  }
}

/**
 * Transform multiple snapshots into a multi-day view.
 * Intraday data comes from the most recent snapshot's breakdown.
 */
export function transformQueuePerformanceHistory(
  snapshots: ReportSnapshot[],
): QueuePerformanceData {
  if (snapshots.length === 0) {
    throw new Error('No snapshots available')
  }

  const sorted = [...snapshots].sort(
    (a, b) => new Date(a.periodStart).getTime() - new Date(b.periodStart).getTime(),
  )

  const dailyRows: QueueDayRow[] = []
  let latestTransformed: QueuePerformanceData | null = null

  for (const snapshot of sorted) {
    const transformed = transformQueuePerformancePayload(snapshot)
    dailyRows.push(...transformed.daily)
    latestTransformed = transformed
  }

  // latestTransformed is always set because snapshots.length > 0
  const latest = latestTransformed!
  const latestSnapshot = sorted[sorted.length - 1]!
  const firstSnapshot = sorted[0]!

  return {
    daily: dailyRows,
    intraday: latest.intraday,
    queues: latest.queues,
    voicePct: latest.voicePct,
    webchatPct: latest.webchatPct,
    kpi: latest.kpi,
    meta: {
      snapshotId: latestSnapshot.id,
      periodStart: firstSnapshot.periodStart,
      periodEnd: latestSnapshot.periodEnd,
      fetchedAt: new Date().toISOString(),
    },
  }
}

// ─── Agent Performance Transforms ────────────────────────────────────────────

/**
 * Transform a single agent-kpi-productivity snapshot into dashboard format.
 * Expected payload shape: { report: [...agent objects with user, talk_time, etc.] }
 */
export function transformAgentPerformancePayload(
  snapshot: ReportSnapshot,
): AgentPerformanceData {
  const payload = snapshot.payload as AgentPerformancePayload
  const report = payload.report ?? []

  const agents: AgentRow[] = report
    .filter(row => row.answered_calls > 0)
    .map(row => {
      const talkTime = row.talk_time ?? 0
      const holdTimeSec = row.ix_hold_time ?? 0
      const wrapTime = row.wrap_time ?? 0
      const aht = talkTime + holdTimeSec + wrapTime

      return {
        agent: row.user?.label ?? `Agent ${row.user?.id ?? 'Unknown'}`,
        callsHandled: row.answered_calls,
        avgDuration: formatDuration(aht),
        holdTime: formatDuration(holdTimeSec),
        talkTime: Math.round(talkTime),
        holdTimeSec: Math.round(holdTimeSec),
        wrapTime: Math.round(wrapTime),
      }
    })
    .sort((a, b) => b.callsHandled - a.callsHandled)

  const totalCalls = agents.reduce((s, a) => s + a.callsHandled, 0)
  const activeAgents = agents.length
  const avgAht = agents.length > 0
    ? agents.reduce((s, a) => s + a.talkTime + a.holdTimeSec + a.wrapTime, 0) / agents.length
    : 0

  return {
    agents,
    kpi: {
      activeAgents,
      totalCalls,
      avgHandle: formatDuration(avgAht),
      aht: Math.round(avgAht),
    },
    meta: {
      snapshotId: snapshot.id,
      periodStart: snapshot.periodStart,
      periodEnd: snapshot.periodEnd,
      fetchedAt: new Date().toISOString(),
    },
  }
}

/**
 * Aggregate multiple agent performance snapshots.
 * Uses the most recent snapshot's per-agent breakdown; sums calls across days for KPIs.
 */
export function transformAgentPerformanceHistory(
  snapshots: ReportSnapshot[],
): AgentPerformanceData {
  if (snapshots.length === 0) throw new Error('No snapshots available')

  const sorted = [...snapshots].sort(
    (a, b) => new Date(a.periodStart).getTime() - new Date(b.periodStart).getTime(),
  )

  // Use latest snapshot's per-agent breakdown as the table / chart data
  const latest = transformAgentPerformancePayload(sorted[sorted.length - 1]!)

  // Sum totalCalls across all snapshots for the KPI card
  const totalCalls = sorted.reduce((sum, snap) => {
    const p = snap.payload as AgentPerformancePayload
    return sum + (p.report?.reduce((s, r) => s + (r.answered_calls ?? 0), 0) ?? 0)
  }, 0)

  return {
    ...latest,
    kpi: { ...latest.kpi, totalCalls },
    meta: {
      ...latest.meta,
      periodStart: sorted[0]!.periodStart,
      periodEnd: sorted[sorted.length - 1]!.periodEnd,
    },
  }
}

// ─── Summary Productivity Transforms ───────────────────────────────────────

/**
 * Transform a single summary-productivity snapshot into dashboard format.
 * Expected payload shape: { report: { counts: {...}, durations: {...}, dispositions: [...] } }
 * NOTE: This endpoint returns DISPOSITION data (categories), not per-agent data.
 */
export function transformSummaryProductivityPayload(
  snapshot: ReportSnapshot,
): ProductivitySummaryData {
  const payload = snapshot.payload as SummaryProductivityPayload
  const report = payload.report
  const counts = report?.counts
  const dispositions = report?.dispositions ?? []

  // Transform dispositions into table rows
  const dispositionRows: ProductivityDispositionRow[] = dispositions
    .filter(d => d.count > 0)
    .map(d => ({
      category: d.name,
      count: d.count,
      avgHandleTime: formatDuration(Math.round(d.avg_handle_time)),
      totalSeconds: Math.round(d.seconds),
      uniqueContacts: d.unique_contacts,
      calls: d.count_calls,
      emails: d.count_email,
      chats: d.count_chat,
      sms: d.count_sms,
    }))
    .sort((a, b) => b.count - a.count)

  const totalCalls = counts?.count_total ?? 0
  const inboundCalls = counts?.count_inbound ?? 0
  const outboundCalls = counts?.count_outbound ?? 0
  const sla = counts?.sla_percentage ?? 0
  const avgHandleTime = counts?.avg_handle_time ?? 0
  const queueAnswered = counts?.count_queue_answered ?? 0
  const abandoned = counts?.count_abandoned ?? 0

  // Create a single day row from this snapshot's data
  const periodStart = new Date(snapshot.periodStart)
  const dateStr = periodStart.toISOString().split('T')[0]

  const daily: ProductivityDayRow[] = [
    {
      date: dateStr,
      label: shortDate(dateStr),
      totalCalls,
      inboundCalls,
      outboundCalls,
    },
  ]

  return {
    daily,
    dispositions: dispositionRows,
    kpi: {
      totalCalls,
      inboundCalls,
      outboundCalls,
      sla,
      avgHandleTime: formatDuration(Math.round(avgHandleTime)),
      queueAnswered,
      abandoned,
    },
    meta: {
      snapshotId: snapshot.id,
      periodStart: snapshot.periodStart,
      periodEnd: snapshot.periodEnd,
      fetchedAt: new Date().toISOString(),
    },
  }
}

/**
 * Aggregate multiple summary productivity snapshots for historical view.
 */
export function transformSummaryProductivityHistory(
  snapshots: ReportSnapshot[],
): ProductivitySummaryData {
  if (snapshots.length === 0) throw new Error('No snapshots available')

  const sorted = [...snapshots].sort(
    (a, b) => new Date(a.periodStart).getTime() - new Date(b.periodStart).getTime(),
  )

  const dailyRows: ProductivityDayRow[] = []
  let latestTransformed: ProductivitySummaryData | null = null

  for (const snapshot of sorted) {
    const transformed = transformSummaryProductivityPayload(snapshot)
    dailyRows.push(...transformed.daily)
    latestTransformed = transformed
  }

  const latest = latestTransformed!
  const latestSnapshot = sorted[sorted.length - 1]!
  const firstSnapshot = sorted[0]!

  return {
    daily: dailyRows,
    dispositions: latest.dispositions,
    kpi: latest.kpi,
    meta: {
      snapshotId: latestSnapshot.id,
      periodStart: firstSnapshot.periodStart,
      periodEnd: latestSnapshot.periodEnd,
      fetchedAt: new Date().toISOString(),
    },
  }
}

// ─── Conversation History API ──────────────────────────────────────────────

export async function fetchConversationHistoryLatest(
  getToken: GetToken,
  tenantSlug?: string,
): Promise<{ report: ReportSnapshot }> {
  const qs = tenantSlug ? `?tenantSlug=${encodeURIComponent(tenantSlug)}` : ''
  return authJsonRequest(getToken, `/api/reports/conversation-history/latest${qs}`)
}

export async function fetchConversationHistoryHistory(
  getToken: GetToken,
  opts: { tenantSlug?: string; from?: string; to?: string; limit?: number } = {},
): Promise<{ reports: ReportSnapshot[] }> {
  const params = new URLSearchParams()
  params.set('reportTypeKey', 'conversation-history')
  if (opts.tenantSlug) params.set('tenantSlug', opts.tenantSlug)
  if (opts.from) params.set('from', opts.from)
  if (opts.to) params.set('to', opts.to)
  if (opts.limit) params.set('limit', String(opts.limit))
  return authJsonRequest(getToken, `/api/reports/?${params.toString()}`)
}

// ─── Conversation History Transforms ───────────────────────────────────────

const CONVO_SENTIMENT_COLORS: Record<string, string> = {
  Positive: '#22c55e',
  Neutral: '#f59e0b',
  Negative: '#ef4444',
}

function formatConversationDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = Math.round(totalSeconds % 60)
  if (h > 0) return `${h}h ${m}m ${s}s`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

function mapSentiment(sentiment: string | null | undefined): 'Positive' | 'Neutral' | 'Negative' {
  if (sentiment === '1' || sentiment === 'Positive') return 'Positive'
  if (sentiment === '-1' || sentiment === 'Negative') return 'Negative'
  return 'Neutral'
}

function mapChannel(channelTypes?: string[], departments?: string[]): string {
  if (channelTypes?.includes('0')) return 'Voice'
  if (channelTypes?.includes('1')) return 'SMS'
  if (channelTypes?.includes('3')) return 'Email'
  if (channelTypes?.includes('12')) return 'Callback'
  if (departments?.length) return departments[0]!
  return 'Phone'
}

export function transformConversationHistoryPayload(
  snapshot: ReportSnapshot,
): ConversationHistoryData {
  const payload = snapshot.payload as ConversationHistoryPayload
  const records = Array.isArray(payload?.report) ? payload.report : []

  // Transform records to conversation rows
  const conversations: ConversationRow[] = records.map(record => {
    const durationSec = record.duration ?? (record.total_talk_time ?? 0) + (record.total_wrap_time ?? 0)
    const agent = record.users?.[0]?.label ?? 'Unknown'

    return {
      id: String(record.id),
      dateTime: record.start_at ?? new Date(0).toISOString(),
      agent,
      channel: mapChannel(record.channel_types, record.departments),
      duration: formatConversationDuration(Math.round(durationSec)),
      sentiment: mapSentiment(record.sentiment),
      csat: record.csat ?? 0,
      aiSummary: record.ai_summary ?? '-',
      rawSeconds: Math.round(durationSec),
    }
  }).sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime())

  // Calculate sentiment distribution
  const sentimentCounts = { Positive: 0, Neutral: 0, Negative: 0 }
  conversations.forEach(c => {
    if (sentimentCounts[c.sentiment] !== undefined) {
      sentimentCounts[c.sentiment]++
    }
  })

  const sentimentDist: ConversationSentimentItem[] = [
    { name: 'Positive' as const, value: sentimentCounts.Positive, color: CONVO_SENTIMENT_COLORS.Positive },
    { name: 'Neutral' as const, value: sentimentCounts.Neutral, color: CONVO_SENTIMENT_COLORS.Neutral },
    { name: 'Negative' as const, value: sentimentCounts.Negative, color: CONVO_SENTIMENT_COLORS.Negative },
  ].filter(s => s.value > 0)

  // Build daily breakdown from conversation timestamps
  const dailyMap = new Map<string, { total: number; csatSum: number; positive: number; neutral: number; negative: number }>()

  conversations.forEach(c => {
    const date = new Date(c.dateTime).toISOString().split('T')[0]
    const existing = dailyMap.get(date) ?? { total: 0, csatSum: 0, positive: 0, neutral: 0, negative: 0 }
    existing.total++
    existing.csatSum += c.csat
    existing[c.sentiment.toLowerCase() as 'positive' | 'neutral' | 'negative']++
    dailyMap.set(date, existing)
  })

  const daily: ConversationDayRow[] = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, stats]) => ({
      date,
      label: shortDate(date),
      total: stats.total,
      avgCsat: stats.total > 0 ? stats.csatSum / stats.total : 0,
      positive: stats.positive,
      neutral: stats.neutral,
      negative: stats.negative,
    }))

  // Calculate KPIs
  const total = conversations.length
  const avgCsat = conversations.length > 0
    ? conversations.reduce((s, c) => s + c.csat, 0) / conversations.length
    : 0
  const positiveCount = sentimentCounts.Positive
  const negativeCount = sentimentCounts.Negative

  return {
    conversations,
    daily,
    sentimentDist,
    kpi: {
      total,
      avgCsat,
      positivePct: total > 0 ? (positiveCount / total) * 100 : 0,
      negativePct: total > 0 ? (negativeCount / total) * 100 : 0,
    },
    meta: {
      snapshotId: snapshot.id,
      periodStart: snapshot.periodStart,
      periodEnd: snapshot.periodEnd,
      fetchedAt: new Date().toISOString(),
    },
  }
}

/**
 * Aggregate multiple conversation history snapshots for historical view.
 */
export function transformConversationHistoryHistory(
  snapshots: ReportSnapshot[],
): ConversationHistoryData {
  if (snapshots.length === 0) throw new Error('No snapshots available')

  const sorted = [...snapshots].sort(
    (a, b) => new Date(a.periodStart).getTime() - new Date(b.periodStart).getTime(),
  )

  const dailyRows: ConversationDayRow[] = []
  let latestTransformed: ConversationHistoryData | null = null

  for (const snapshot of sorted) {
    const transformed = transformConversationHistoryPayload(snapshot)
    dailyRows.push(...transformed.daily)
    latestTransformed = transformed
  }

  const latest = latestTransformed!
  const latestSnapshot = sorted[sorted.length - 1]!
  const firstSnapshot = sorted[0]!

  // Merge all conversations from all snapshots, dedupe by ID
  const allConversations = new Map<string, ConversationRow>()
  for (const snapshot of sorted) {
    const transformed = transformConversationHistoryPayload(snapshot)
    for (const conv of transformed.conversations) {
      allConversations.set(conv.id, conv)
    }
  }

  return {
    conversations: Array.from(allConversations.values()).sort(
      (a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime(),
    ),
    daily: dailyRows,
    sentimentDist: latest.sentimentDist,
    kpi: latest.kpi,
    meta: {
      snapshotId: latestSnapshot.id,
      periodStart: firstSnapshot.periodStart,
      periodEnd: latestSnapshot.periodEnd,
      fetchedAt: new Date().toISOString(),
    },
  }
}
