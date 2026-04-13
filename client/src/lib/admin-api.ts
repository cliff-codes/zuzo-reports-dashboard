export type GetToken = () => Promise<string | null>

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000'

export async function authJsonRequest<T>(getToken: GetToken, path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken()
  if (!token) {
    throw new Error('Missing Clerk token')
  }

  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const payload = (await response.json()) as { error?: string }
      if (payload?.error) {
        message = payload.error
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(message)
  }

  return (await response.json()) as T
}

export type AdminClient = {
  id: string
  name: string
  slug: string
  createdAt: string
  adminEmail: string | null
  mustChangePassword: boolean | null
}

export type TenantSettings = {
  tenantId: string
  accessToken: string
  uid: string
  client: string
  updatedAt: string
}

export type TenantReportVisibility = {
  reportTypeKey: string
  reportTypeName: string
  enabled: boolean
}

export async function fetchAdminClients(getToken: GetToken) {
  const payload = await authJsonRequest<{ clients: AdminClient[] }>(getToken, '/api/admin/clients')
  return payload.clients
}

export async function createAdminClient(
  getToken: GetToken,
  input: { tenantName: string; tenantSlug: string; adminEmail: string },
) {
  return authJsonRequest<{ message: string }>(getToken, '/api/admin/clients', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateTenantInfo(
  getToken: GetToken,
  tenantId: string,
  input: { tenantName?: string; tenantSlug?: string },
) {
  return authJsonRequest<{ message: string }>(getToken, `/api/admin/tenants/${tenantId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export async function fetchTenantSettings(getToken: GetToken, tenantId: string) {
  const payload = await authJsonRequest<{ tenantId: string; settings: TenantSettings }>(
    getToken,
    `/api/admin/tenants/${tenantId}/settings`,
  )
  return payload.settings
}

export async function updateTenantSettings(
  getToken: GetToken,
  tenantId: string,
  input: { accessToken: string; uid: string; client: string },
) {
  return authJsonRequest<{ message: string }>(getToken, `/api/admin/tenants/${tenantId}/settings`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export async function fetchTenantReports(getToken: GetToken, tenantId: string) {
  const payload = await authJsonRequest<{ tenantId: string; reports: TenantReportVisibility[] }>(
    getToken,
    `/api/admin/tenants/${tenantId}/reports`,
  )
  return payload.reports
}

export async function updateTenantReportVisibility(
  getToken: GetToken,
  tenantId: string,
  input: { reportTypeKey: string; enabled: boolean },
) {
  return authJsonRequest<{ message: string }>(getToken, `/api/admin/tenants/${tenantId}/reports`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

// ─── Cron triggers ────────────────────────────────────────────────────────────

export type CronFrequency = 'daily' | 'hourly' | 'weekly' | 'monthly'
export type DataPeriod = 'today' | 'yesterday' | 'last_7_days' | 'last_30_days'
export type CronRunStatus = 'running' | 'success' | 'partial' | 'error'

export type CronTrigger = {
  id: string
  tenantId: string
  tenantName: string
  triggerTime: string
  frequency: CronFrequency
  dataPeriod: DataPeriod
  selectedEndpoints: string[]
  enabled: boolean
  lastRunAt: string | null
  lastStatus: CronRunStatus | null
  createdAt: string
  updatedAt: string
}

export type SyncRunSource = 'midnight_cron' | 'scheduled_cron' | 'manual_cron' | 'api_ingest' | 'api_sync'
export type SyncReportStatus = 'ingested' | 'duplicate_skipped' | 'skipped' | 'failed'

export type SyncRun = {
  id: string
  batchId: string
  source: SyncRunSource
  cronTriggerId: string | null
  tenantId: string
  tenantName: string
  tenantSlug: string
  reportKeys: string[]
  status: CronRunStatus
  ingestedCount: number
  skippedCount: number
  failedCount: number
  errorSummary: string | null
  periodStart: string
  periodEnd: string
  durationMs: number | null
  startedAt: string
  endedAt: string | null
}

export type SyncRunReport = {
  id: string
  reportKey: string
  status: SyncReportStatus
  errorMessage: string | null
  durationMs: number | null
  snapshotId: string | null
  createdAt: string
}

export type SyncLogStats = {
  totalRuns: number
  totalIngested: number
  totalSkipped: number
  totalFailed: number
  avgDurationMs: number
  byStatus: {
    success: number
    partial: number
    error: number
    running: number
  }
}

export type SyncLogsFilters = {
  tenantId?: string
  cronTriggerId?: string
  source?: SyncRunSource | ''
  status?: CronRunStatus | ''
  from?: string
  to?: string
  limit?: number
  offset?: number
}

export async function fetchCronTriggers(getToken: GetToken) {
  const payload = await authJsonRequest<{ triggers: CronTrigger[] }>(getToken, '/api/admin/cron-triggers')
  return payload.triggers
}

export async function createCronTrigger(
  getToken: GetToken,
  input: {
    tenantId: string
    triggerTime: string
    frequency: CronFrequency
    dataPeriod: DataPeriod
    selectedEndpoints: string[]
    enabled?: boolean
  },
) {
  return authJsonRequest<{ message: string; trigger: CronTrigger }>(getToken, '/api/admin/cron-triggers', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateCronTrigger(
  getToken: GetToken,
  triggerId: string,
  input: Partial<{
    triggerTime: string
    frequency: CronFrequency
    dataPeriod: DataPeriod
    selectedEndpoints: string[]
    enabled: boolean
  }>,
) {
  return authJsonRequest<{ message: string; trigger: CronTrigger }>(
    getToken,
    `/api/admin/cron-triggers/${triggerId}`,
    { method: 'PUT', body: JSON.stringify(input) },
  )
}

export async function deleteCronTrigger(getToken: GetToken, triggerId: string) {
  return authJsonRequest<{ message: string }>(getToken, `/api/admin/cron-triggers/${triggerId}`, {
    method: 'DELETE',
  })
}

export async function runCronTrigger(getToken: GetToken, triggerId: string) {
  return authJsonRequest<{ message: string }>(getToken, `/api/admin/cron-triggers/${triggerId}/run`, {
    method: 'POST',
  })
}

// ─── Sync logs ────────────────────────────────────────────────────────────────

export async function fetchSyncLogs(getToken: GetToken, opts?: SyncLogsFilters) {
  const params = new URLSearchParams()
  if (opts?.tenantId)      params.set('tenantId',      opts.tenantId)
  if (opts?.cronTriggerId) params.set('cronTriggerId',  opts.cronTriggerId)
  if (opts?.source)        params.set('source',         opts.source)
  if (opts?.status)        params.set('status',         opts.status)
  if (opts?.from)          params.set('from',           opts.from)
  if (opts?.to)            params.set('to',             opts.to)
  if (opts?.limit)         params.set('limit',          String(opts.limit))
  if (opts?.offset)        params.set('offset',         String(opts.offset))
  const qs = params.toString()
  return authJsonRequest<{ total: number; limit: number; offset: number; runs: SyncRun[] }>(
    getToken,
    `/api/admin/sync-logs${qs ? `?${qs}` : ''}`,
  )
}

export async function fetchSyncLogStats(
  getToken: GetToken,
  opts?: Pick<SyncLogsFilters, 'tenantId' | 'source' | 'from' | 'to'>,
) {
  const params = new URLSearchParams()
  if (opts?.tenantId) params.set('tenantId', opts.tenantId)
  if (opts?.source)   params.set('source',   opts.source)
  if (opts?.from)     params.set('from',     opts.from)
  if (opts?.to)       params.set('to',       opts.to)
  const qs = params.toString()
  return authJsonRequest<SyncLogStats>(getToken, `/api/admin/sync-logs/stats${qs ? `?${qs}` : ''}`)
}

export async function fetchSyncLogDetail(getToken: GetToken, runId: string) {
  return authJsonRequest<{ run: SyncRun; reports: SyncRunReport[] }>(
    getToken,
    `/api/admin/sync-logs/${runId}`,
  )
}
