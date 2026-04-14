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

// ─── Interval Reports Transforms ─────────────────────────────────────────────

/**
 * Transform a single queue-performance snapshot into hourly interval buckets.
 * Groups the 15-minute breakdown slots into 60-minute buckets.
 * SLA and avg times are volume-weighted within each bucket.
 */
export function transformQueuePerformanceToIntervals(
  snapshot: ReportSnapshot,
): IntervalReportsData {
  const payload = snapshot.payload as QueuePerformancePayload
  const kpi = payload.report?.kpi
  const breakdown = payload.report?.breakdown ?? []

  // Group 15-min slots into hourly buckets keyed by "HH:00"
  const bucketMap = new Map<string, {
    offered: number
    answered: number
    abandoned: number
    slaWeightedSum: number
    slaWeight: number
    waitWeightedSum: number
    waitWeight: number
    handleWeightedSum: number
    handleWeight: number
  }>()

  for (const slot of breakdown) {
    if (!slot.histogram_by_minutes) continue
    const hour = slot.histogram_by_minutes.split(':')[0]!.padStart(2, '0')
    const key = `${hour}:00`

    const existing = bucketMap.get(key) ?? {
      offered: 0, answered: 0, abandoned: 0,
      slaWeightedSum: 0, slaWeight: 0,
      waitWeightedSum: 0, waitWeight: 0,
      handleWeightedSum: 0, handleWeight: 0,
    }

    existing.offered += slot.total
    existing.answered += slot.answered
    existing.abandoned += slot.abandoned

    if (slot.sla_percentage !== null && slot.total > 0) {
      existing.slaWeightedSum += slot.sla_percentage * slot.total
      existing.slaWeight += slot.total
    }
    if (slot.avg_queue_seconds !== null && slot.total > 0) {
      existing.waitWeightedSum += slot.avg_queue_seconds * slot.total
      existing.waitWeight += slot.total
    }
    if (slot.avg_handle_time !== null && slot.answered > 0) {
      existing.handleWeightedSum += slot.avg_handle_time * slot.answered
      existing.handleWeight += slot.answered
    }

    bucketMap.set(key, existing)
  }

  const buckets: IntervalBucketRow[] = Array.from(bucketMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([time, b]) => ({
      time,
      offered: b.offered,
      answered: b.answered,
      abandoned: b.abandoned,
      sla: b.slaWeight > 0 ? parseFloat((b.slaWeightedSum / b.slaWeight).toFixed(1)) : 0,
      avgWait: formatDuration(b.waitWeight > 0 ? b.waitWeightedSum / b.waitWeight : 0),
      avgHandle: formatDuration(b.handleWeight > 0 ? b.handleWeightedSum / b.handleWeight : 0),
    }))

  const totalOffered = kpi?.total ?? 0
  const totalAnswered = kpi?.answered ?? 0
  const answerRate = totalOffered > 0
    ? parseFloat(((totalAnswered / totalOffered) * 100).toFixed(1))
    : 0
  const avgSla = calcWeightedSla(breakdown)

  return {
    buckets,
    viewMode: 'hourly',
    kpi: {
      offered: totalOffered,
      answered: totalAnswered,
      answerRate,
      sla: parseFloat(avgSla.toFixed(1)),
      aht: Math.round(kpi?.avg_handle_time ?? 0),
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
 * Aggregate multiple queue-performance snapshots into daily interval buckets.
 * Each snapshot becomes one row keyed by its period date.
 * Used for last_7_days / last_30_days views where per-hour data would be meaningless.
 */
export function transformQueuePerformanceHistoryToIntervals(
  snapshots: ReportSnapshot[],
): IntervalReportsData {
  if (snapshots.length === 0) throw new Error('No snapshots available')

  const sorted = [...snapshots].sort(
    (a, b) => new Date(a.periodStart).getTime() - new Date(b.periodStart).getTime(),
  )

  const buckets: IntervalBucketRow[] = sorted.map(snapshot => {
    const payload = snapshot.payload as QueuePerformancePayload
    const k = payload.report?.kpi
    const breakdown = payload.report?.breakdown ?? []

    const offered = k?.total ?? 0
    const answered = k?.answered ?? 0
    const abandoned = k?.abandoned ?? 0
    const sla = parseFloat(calcWeightedSla(breakdown).toFixed(1))
    const avgQueueSec = k?.avg_queue_seconds ?? 0
    const avgHandleSec = k?.avg_handle_time ?? 0

    return {
      time: shortDate(snapshot.periodStart),
      offered,
      answered,
      abandoned,
      sla,
      avgWait: formatDuration(avgQueueSec),
      avgHandle: formatDuration(avgHandleSec),
    }
  })

  // Aggregate KPIs across all snapshots
  const totalOffered = buckets.reduce((s, b) => s + b.offered, 0)
  const totalAnswered = buckets.reduce((s, b) => s + b.answered, 0)
  const answerRate = totalOffered > 0
    ? parseFloat(((totalAnswered / totalOffered) * 100).toFixed(1))
    : 0

  // Weighted SLA across all days
  let slaWeightedSum = 0
  let slaWeight = 0
  for (const snapshot of sorted) {
    const payload = snapshot.payload as QueuePerformancePayload
    const breakdown = payload.report?.breakdown ?? []
    const k = payload.report?.kpi
    const dayOffered = k?.total ?? 0
    const daySla = calcWeightedSla(breakdown)
    if (dayOffered > 0) {
      slaWeightedSum += daySla * dayOffered
      slaWeight += dayOffered
    }
  }
  const overallSla = slaWeight > 0 ? parseFloat((slaWeightedSum / slaWeight).toFixed(1)) : 0

  // AHT: average of per-day avg_handle_time weighted by answered calls
  let ahtWeightedSum = 0
  let ahtWeight = 0
  for (const snapshot of sorted) {
    const payload = snapshot.payload as QueuePerformancePayload
    const k = payload.report?.kpi
    const dayAnswered = k?.answered ?? 0
    const dayAht = k?.avg_handle_time ?? 0
    if (dayAnswered > 0 && dayAht > 0) {
      ahtWeightedSum += dayAht * dayAnswered
      ahtWeight += dayAnswered
    }
  }
  const overallAht = ahtWeight > 0 ? Math.round(ahtWeightedSum / ahtWeight) : 0

  const firstSnapshot = sorted[0]!
  const lastSnapshot = sorted[sorted.length - 1]!

  return {
    buckets,
    viewMode: 'daily',
    kpi: {
      offered: totalOffered,
      answered: totalAnswered,
      answerRate,
      sla: overallSla,
      aht: overallAht,
    },
    meta: {
      snapshotId: lastSnapshot.id,
      periodStart: firstSnapshot.periodStart,
      periodEnd: lastSnapshot.periodEnd,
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

// ─── Dispositions Transforms ──────────────────────────────────────────────────

/**
 * Extract full per-disposition detail from a summary-productivity snapshot.
 * Richer than transformSummaryProductivityPayload — includes all channel counts,
 * callbacks, DNC, and unique contacts.
 */
export function transformDispositionsPayload(snapshot: ReportSnapshot): DispositionsData {
  const payload = snapshot.payload as SummaryProductivityPayload
  const dispositions = payload.report?.dispositions ?? []

  const rows: DispositionRow[] = dispositions
    .filter(d => d.count > 0)
    .map(d => ({
      category: d.name,
      count: d.count,
      calls: d.count_calls,
      emails: d.count_email,
      chats: d.count_chat,
      sms: d.count_sms,
      whatsapp: d.count_whatsapp,
      social: d.count_social,
      callbacks: d.count_callback,
      uniqueContacts: d.unique_contacts,
      avgHandleTime: formatDuration(Math.round(d.avg_handle_time)),
    }))
    .sort((a, b) => b.count - a.count)

  const total = rows.reduce((s, r) => s + r.count, 0)
  const topCategory = rows[0]?.category ?? '—'
  const callbacks = rows.reduce((s, r) => s + r.callbacks, 0)
  const dnc = dispositions.filter(d => d.dnc && d.count > 0).reduce((s, d) => s + d.count, 0)

  return {
    dispositions: rows,
    kpi: { total, topCategory, callbacks, dnc },
    meta: {
      snapshotId: snapshot.id,
      periodStart: snapshot.periodStart,
      periodEnd: snapshot.periodEnd,
      fetchedAt: new Date().toISOString(),
    },
  }
}

/**
 * For history, use the most recent snapshot.
 * Summary-productivity dispositions are cumulative for the period.
 */
export function transformDispositionsHistory(snapshots: ReportSnapshot[]): DispositionsData {
  if (snapshots.length === 0) throw new Error('No snapshots available')

  const sorted = [...snapshots].sort(
    (a, b) => new Date(b.periodEnd).getTime() - new Date(a.periodEnd).getTime(),
  )

  const latest = transformDispositionsPayload(sorted[0]!)

  return {
    ...latest,
    meta: {
      ...latest.meta,
      periodStart: sorted[sorted.length - 1]!.periodStart,
      periodEnd: sorted[0]!.periodEnd,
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

// ─── Dispositions Types ───────────────────────────────────────────────────────

export interface DispositionRow {
  category: string
  count: number
  calls: number
  emails: number
  chats: number
  sms: number
  whatsapp: number
  social: number
  callbacks: number
  uniqueContacts: number
  avgHandleTime: string   // formatted "m:ss"
  [key: string]: string | number
}

export interface DispositionsData {
  dispositions: DispositionRow[]
  kpi: {
    total: number
    topCategory: string
    callbacks: number
    dnc: number
  }
  meta: {
    snapshotId: string
    periodStart: string
    periodEnd: string
    fetchedAt: string
  }
}

// ─── Interval Reports Types ──────────────────────────────────────────────────

export interface IntervalBucketRow {
  time: string         // "06:00" for hourly view, "Mon Apr 7" for daily view
  offered: number
  answered: number
  abandoned: number
  sla: number          // 0-100
  avgWait: string      // formatted duration
  avgHandle: string    // formatted duration
  [key: string]: string | number
}

export interface IntervalReportsData {
  buckets: IntervalBucketRow[]
  viewMode: 'hourly' | 'daily'
  kpi: {
    offered: number
    answered: number
    answerRate: number
    sla: number        // 0-100
    aht: number        // seconds, for formatDuration in the page
  }
  meta: {
    snapshotId: string
    periodStart: string
    periodEnd: string
    fetchedAt: string
  }
}

// ─── Response Times Types ─────────────────────────────────────────────────────

/**
 * QContact response_times payload shape.
 * Stored in DB as: { report: <qcontact_response> }
 * All avg_* values are in seconds.
 */
export interface ResponseTimesPayload {
  report: {
    departments: Array<{
      department_id: number
      department_name: string
      avg_chats: number
      avg_emails: number
      avg_whatsapp: number | null
      avg_sms: number
      avg_socials: number
      avg_wait_for_agent_chats: number
      avg_wait_for_agent_emails: number
      avg_wait_for_agent_whatsapp: number | null
      avg_wait_for_agent_sms: number
      avg_wait_for_agent_socials: number
      avg_business_chats: number
      avg_business_emails: number
      avg_business_whatsapp: number | null
      avg_business_sms: number
      avg_business_socials: number
      avg_business_wait_for_agent_chats: number
      avg_business_wait_for_agent_emails: number
      avg_business_wait_for_agent_whatsapp: number | null
      avg_business_wait_for_agent_sms: number
      avg_business_wait_for_agent_socials: number
    }>
    counts: {
      avg_time_to_reply: number           // seconds
      avg_business_time_to_reply: number
      avg_wait_for_agent: number          // seconds
      avg_business_wait_for_agent: number
      avg_wait_for_customer: number       // seconds
      avg_business_wait_for_customer: number
      total_wait_for_customer: number
      total_business_wait_for_customer: number
    }
  }
}

export interface ResponseTimeDeptRow {
  department: string
  chats: string       // formatted duration or "—"
  emails: string
  whatsapp: string
  sms: string
  social: string
  waitForAgent: string
  // raw seconds for sorting / charting
  chatsRaw: number
  waitForAgentRaw: number
  [key: string]: string | number
}

export interface ResponseTimesData {
  departments: ResponseTimeDeptRow[]
  kpi: {
    avgReplyTime: string      // formatted — overall avg across all channels
    avgWaitForAgent: string   // formatted
    avgWaitForCustomer: string
    activeDepts: number       // departments with at least one non-zero channel avg
  }
  meta: {
    snapshotId: string
    periodStart: string
    periodEnd: string
    fetchedAt: string
  }
}

// ─── Case Summary Types ───────────────────────────────────────────────────────

/**
 * Actual QContact case_summary payload shape (verified from live data).
 * breakdown is per-category (grouped_by), NOT per-day — no histogram_date.
 * avg_resolution: seconds | avg_first_response: hours (small decimal)
 */
export interface CaseSummaryPayload {
  report: {
    summary: {
      count: number
      count_closed: number
      count_solved: number
      count_one_touch: number
      avg_resolution: number | null       // seconds
      avg_first_response: number | null   // hours (e.g. 0.035 = ~2 min)
      avg_final_solved: number | null
      avg_first_solved: number | null
    }
    breakdown: Array<{
      grouped_by: string                  // human-readable category name
      count: number
      count_closed: number
      count_solved: number
      count_one_touch: number
      avg_resolution: number | null       // seconds
      avg_first_response: number | null   // hours
      statuses: Record<string, number>    // e.g. { "Open": 382, "Closed": 194 }
      raw: {
        key: string
        [key: string]: unknown
      }
    }>
    sla_policy_breakdown: unknown[]
  }
}

export interface CaseCategoryRow {
  category: string
  total: number
  open: number
  closed: number
  other: number                  // In Progress + Pending + anything else
  avgResolutionDays: string      // formatted "X.X days" or "—"
  [key: string]: string | number // index signature for DataTable
}

export interface CaseStatusSlice {
  status: string
  count: number
}

export interface CaseSummaryData {
  categories: CaseCategoryRow[]
  statusDist: CaseStatusSlice[]  // aggregated across all categories
  kpi: {
    total: number
    closed: number
    solved: number
    open: number
    oneTouch: number
    avgResolutionDays: number    // converted from seconds
    avgFirstResponseMin: number  // converted from hours → minutes for display
  }
  meta: {
    snapshotId: string
    periodStart: string
    periodEnd: string
    fetchedAt: string
  }
}

// ─── Case Summary API Functions ───────────────────────────────────────────────

export async function fetchCaseSummaryLatest(
  getToken: GetToken,
  tenantSlug?: string,
): Promise<{ report: ReportSnapshot }> {
  const qs = tenantSlug ? `?tenantSlug=${encodeURIComponent(tenantSlug)}` : ''
  return authJsonRequest(getToken, `/api/reports/case-summary/latest${qs}`)
}

export async function fetchCaseSummaryHistory(
  getToken: GetToken,
  opts: { tenantSlug?: string; from?: string; to?: string; limit?: number } = {},
): Promise<{ reports: ReportSnapshot[] }> {
  const params = new URLSearchParams()
  params.set('reportTypeKey', 'case-summary')
  if (opts.tenantSlug) params.set('tenantSlug', opts.tenantSlug)
  if (opts.from) params.set('from', opts.from)
  if (opts.to) params.set('to', opts.to)
  if (opts.limit) params.set('limit', String(opts.limit))
  return authJsonRequest(getToken, `/api/reports/?${params.toString()}`)
}

// ─── Case Summary Transforms ──────────────────────────────────────────────────

function secondsToDays(seconds: number | null): number {
  if (!seconds) return 0
  return parseFloat((seconds / 86400).toFixed(1))
}

function hoursToMinutes(hours: number | null): number {
  if (!hours) return 0
  return Math.round(hours * 60)
}

function fmtDays(seconds: number | null): string {
  if (!seconds) return '—'
  const days = seconds / 86400
  if (days < 1) {
    const hrs = seconds / 3600
    return hrs < 1 ? `${Math.round(seconds / 60)}m` : `${hrs.toFixed(1)}h`
  }
  return `${days.toFixed(1)}d`
}

/**
 * Transform a single case-summary snapshot into dashboard format.
 * Breakdown is per category (grouped_by), not per day.
 */
export function transformCaseSummaryPayload(snapshot: ReportSnapshot): CaseSummaryData {
  const payload = snapshot.payload as CaseSummaryPayload
  const summary = payload.report?.summary
  const breakdown = payload.report?.breakdown ?? []

  // Aggregate status counts across all categories
  const statusMap = new Map<string, number>()
  for (const cat of breakdown) {
    for (const [status, count] of Object.entries(cat.statuses ?? {})) {
      statusMap.set(status, (statusMap.get(status) ?? 0) + count)
    }
  }

  const statusDist: CaseStatusSlice[] = Array.from(statusMap.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count)

  // Derive open count from statuses (anything not Closed/Solved)
  const openCount = statusMap.get('Open') ?? 0

  // Per-category rows sorted by total desc
  const categories: CaseCategoryRow[] = breakdown
    .filter(cat => cat.grouped_by && cat.grouped_by.toLowerCase() !== 'none')
    .map(cat => {
      const closedCount = cat.statuses?.['Closed'] ?? cat.count_closed
      const openCatCount = cat.statuses?.['Open'] ?? 0
      const other = cat.count - closedCount - openCatCount

      return {
        category: cat.grouped_by,
        total: cat.count,
        open: openCatCount,
        closed: closedCount,
        other: Math.max(0, other),
        avgResolutionDays: fmtDays(cat.avg_resolution),
      }
    })
    .sort((a, b) => b.total - a.total)

  return {
    categories,
    statusDist,
    kpi: {
      total: summary?.count ?? 0,
      closed: summary?.count_closed ?? 0,
      solved: summary?.count_solved ?? 0,
      open: openCount,
      oneTouch: summary?.count_one_touch ?? 0,
      avgResolutionDays: secondsToDays(summary?.avg_resolution ?? null),
      avgFirstResponseMin: hoursToMinutes(summary?.avg_first_response ?? null),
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
 * For history (multiple snapshots), prefer snapshots that have actual data.
 * Daily syncs often return count=0 for case-summary (cases accumulate over wide ranges).
 *
 * When a requested [from, to] window is provided, prefer the snapshot whose period
 * most closely aligns with it: a snapshot that was specifically synced for that range
 * will have periodStart >= from, so we sort by how close periodStart is to from.
 * Among equally close candidates, prefer the one with the latest periodEnd.
 * Falls back to all snapshots if none have data.
 */
export function transformCaseSummaryHistory(
  snapshots: ReportSnapshot[],
  requestedFrom?: Date,
  requestedTo?: Date,
): CaseSummaryData {
  if (snapshots.length === 0) throw new Error('No snapshots available')

  // Prefer snapshots that actually contain case data
  const withData = snapshots.filter(s => {
    const p = s.payload as CaseSummaryPayload
    return (p.report?.summary?.count ?? 0) > 0
  })

  const candidates = withData.length > 0 ? withData : snapshots

  let best: ReportSnapshot

  if (requestedFrom && requestedTo) {
    const fromMs = requestedFrom.getTime()
    // Score: prefer snapshot whose periodStart is closest to (but not before) requestedFrom.
    // Secondary: prefer latest periodEnd for widest coverage.
    best = [...candidates].sort((a, b) => {
      const aStart = new Date(a.periodStart).getTime()
      const bStart = new Date(b.periodStart).getTime()
      const aEnd = new Date(a.periodEnd).getTime()
      const bEnd = new Date(b.periodEnd).getTime()
      // Distance of periodStart from the requested from — lower is better
      const aDist = Math.abs(aStart - fromMs)
      const bDist = Math.abs(bStart - fromMs)
      if (aDist !== bDist) return aDist - bDist
      // Tie-break: wider period (later periodEnd) wins
      return bEnd - aEnd
    })[0]!
  } else {
    // No range preference — pick latest periodEnd
    best = [...candidates].sort(
      (a, b) => new Date(b.periodEnd).getTime() - new Date(a.periodEnd).getTime(),
    )[0]!
  }

  const result = transformCaseSummaryPayload(best)

  return {
    ...result,
    meta: {
      ...result.meta,
      periodStart: best.periodStart,
      periodEnd: best.periodEnd,
    },
  }
}

// ─── Response Times API Functions ─────────────────────────────────────────────

export async function fetchResponseTimesLatest(
  getToken: GetToken,
  tenantSlug?: string,
): Promise<{ report: ReportSnapshot }> {
  const qs = tenantSlug ? `?tenantSlug=${encodeURIComponent(tenantSlug)}` : ''
  return authJsonRequest(getToken, `/api/reports/response-times/latest${qs}`)
}

export async function fetchResponseTimesHistory(
  getToken: GetToken,
  opts: { tenantSlug?: string; from?: string; to?: string; limit?: number } = {},
): Promise<{ reports: ReportSnapshot[] }> {
  const params = new URLSearchParams()
  params.set('reportTypeKey', 'response-times')
  if (opts.tenantSlug) params.set('tenantSlug', opts.tenantSlug)
  if (opts.from) params.set('from', opts.from)
  if (opts.to) params.set('to', opts.to)
  if (opts.limit) params.set('limit', String(opts.limit))
  return authJsonRequest(getToken, `/api/reports/?${params.toString()}`)
}

// ─── Response Times Transforms ────────────────────────────────────────────────

function fmtSeconds(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return '—'
  const s = Math.round(seconds)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const rem = s % 60
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`
}

/**
 * Transform a single response-times snapshot into dashboard format.
 * Payload shape: { report: { departments: [...], counts: {...} } }
 * All avg_* values are in seconds.
 */
export function transformResponseTimesPayload(snapshot: ReportSnapshot): ResponseTimesData {
  const payload = snapshot.payload as ResponseTimesPayload
  const departments = payload.report?.departments ?? []
  const counts = payload.report?.counts

  const deptRows: ResponseTimeDeptRow[] = departments
    .map(d => {
      const chatsRaw = d.avg_chats ?? 0
      const waitForAgentRaw = d.avg_wait_for_agent_chats ?? 0

      return {
        department: d.department_name,
        chats: fmtSeconds(d.avg_chats),
        emails: fmtSeconds(d.avg_emails),
        whatsapp: fmtSeconds(d.avg_whatsapp),
        sms: fmtSeconds(d.avg_sms),
        social: fmtSeconds(d.avg_socials),
        waitForAgent: fmtSeconds(d.avg_wait_for_agent_chats),
        chatsRaw,
        waitForAgentRaw,
      }
    })
    .sort((a, b) => b.chatsRaw - a.chatsRaw)

  const activeDepts = departments.filter(d =>
    (d.avg_chats ?? 0) > 0 ||
    (d.avg_emails ?? 0) > 0 ||
    (d.avg_whatsapp ?? 0) > 0 ||
    (d.avg_sms ?? 0) > 0 ||
    (d.avg_socials ?? 0) > 0,
  ).length

  return {
    departments: deptRows,
    kpi: {
      avgReplyTime: fmtSeconds(counts?.avg_time_to_reply),
      avgWaitForAgent: fmtSeconds(counts?.avg_wait_for_agent),
      avgWaitForCustomer: fmtSeconds(counts?.avg_wait_for_customer),
      activeDepts,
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
 * For history, use the most recent snapshot.
 * Response times is a range aggregate — the latest snapshot covers the widest period.
 */
export function transformResponseTimesHistory(snapshots: ReportSnapshot[]): ResponseTimesData {
  if (snapshots.length === 0) throw new Error('No snapshots available')

  const sorted = [...snapshots].sort(
    (a, b) => new Date(b.periodEnd).getTime() - new Date(a.periodEnd).getTime(),
  )

  const latest = transformResponseTimesPayload(sorted[0]!)

  return {
    ...latest,
    meta: {
      ...latest.meta,
      periodStart: sorted[sorted.length - 1]!.periodStart,
      periodEnd: sorted[0]!.periodEnd,
    },
  }
}
