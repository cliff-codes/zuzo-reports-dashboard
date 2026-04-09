import { getLast30Days, shortDate } from './utils'

const days = getLast30Days()

// ─── TENANTS ────────────────────────────────────────────────────────────────
export interface Tenant {
  id: number
  name: string
  slug: string
  baseUrl: string
  status: 'active' | 'inactive'
  lastSync: string | null
  contactEmail: string
}

export const tenants: Tenant[] = [
  {
    id: 1,
    name: 'Game Park Limited',
    slug: 'gameparklimited',
    baseUrl: 'https://gameparklimited.qcontact.com',
    status: 'active',
    lastSync: '2026-04-09T06:00:00Z',
    contactEmail: 'ops@gameparklimited.com',
  },
  {
    id: 2,
    name: 'Retailer Co',
    slug: 'retailerco',
    baseUrl: 'https://retailerco.qcontact.com',
    status: 'active',
    lastSync: '2026-04-09T05:30:00Z',
    contactEmail: 'admin@retailerco.com',
  },
  {
    id: 3,
    name: 'BetaCorp',
    slug: 'betacorp',
    baseUrl: 'https://betacorp.qcontact.com',
    status: 'inactive',
    lastSync: null,
    contactEmail: 'tech@betacorp.com',
  },
]

// ─── REPORT PERMISSIONS ─────────────────────────────────────────────────────
export interface ReportPermissions {
  queuePerformance: boolean
  agentPerformance: boolean
  productivitySummary: boolean
  conversations: boolean
  dispositions: boolean
  intervalReports: boolean
  cases: boolean
  responseTimes: boolean
}

export const reportPermissions: Record<number, ReportPermissions> = {
  1: {
    queuePerformance: true,
    agentPerformance: true,
    productivitySummary: true,
    conversations: true,
    dispositions: true,
    intervalReports: true,
    cases: false,
    responseTimes: true,
  },
  2: {
    queuePerformance: true,
    agentPerformance: false,
    productivitySummary: true,
    conversations: false,
    dispositions: true,
    intervalReports: false,
    cases: true,
    responseTimes: true,
  },
  3: {
    queuePerformance: false,
    agentPerformance: false,
    productivitySummary: false,
    conversations: false,
    dispositions: false,
    intervalReports: false,
    cases: false,
    responseTimes: false,
  },
}

// ─── MOCK USERS ─────────────────────────────────────────────────────────────
export type UserRole = 'super_admin' | 'tenant_admin' | 'tenant_user'

export interface MockUser {
  id: number
  email: string
  password: string
  role: UserRole
  tenantId: number | null
  name: string
}

export const mockUsers: MockUser[] = [
  { id: 1, email: 'admin@zuzo.com', password: 'admin123', role: 'super_admin', tenantId: null, name: 'Zuzo Admin' },
  { id: 2, email: 'admin@gamepark.com', password: 'client123', role: 'tenant_admin', tenantId: 1, name: 'Game Park Admin' },
  { id: 3, email: 'user@gamepark.com', password: 'user123', role: 'tenant_user', tenantId: 1, name: 'GP User' },
  { id: 4, email: 'admin@retailerco.com', password: 'client123', role: 'tenant_admin', tenantId: 2, name: 'Retailer Admin' },
]

// ─── HELPERS ────────────────────────────────────────────────────────────────
function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}
function jitter(base: number, pct = 0.15) {
  return Math.round(base * (1 + (Math.random() * 2 - 1) * pct))
}

// ─── 1. QUEUE PERFORMANCE ───────────────────────────────────────────────────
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
}

export interface IntervalRow {
  time: string
  offered: number
  answered: number
}

function buildQueueDays(baseOffered: number): QueueDayRow[] {
  return days.map(date => {
    const offered = jitter(baseOffered)
    const answered = Math.round(offered * (0.82 + Math.random() * 0.12))
    const abandoned = offered - answered
    const answerRate = parseFloat(((answered / offered) * 100).toFixed(1))
    const sla = parseFloat((78 + Math.random() * 18).toFixed(1))
    return {
      date,
      label: shortDate(date),
      offered,
      answered,
      abandoned,
      answerRate,
      sla,
      avgWaitTime: rand(30, 120),
      avgHandleTime: rand(200, 480),
    }
  })
}

export const queuePerformanceData: Record<number, {
  daily: QueueDayRow[]
  intraday: IntervalRow[]
  queues: QueueRow[]
  voicePct: number
  webchatPct: number
  kpi: { offered: number; answered: number; answerRate: number; sla: number; aht: number }
}> = {
  1: (() => {
    const daily = buildQueueDays(420)
    const last = daily[daily.length - 1]
    return {
      daily,
      intraday: Array.from({ length: 18 }, (_, i) => ({
        time: `${String(7 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`,
        offered: rand(8, 55),
        answered: rand(6, 50),
      })),
      queues: [
        { queue: 'General Enquiries', offered: 1820, answered: 1640, abandoned: 180, sla: 88.2, avgWait: '0:45', avgHandle: '4:12' },
        { queue: 'Technical Support', offered: 940, answered: 820, abandoned: 120, sla: 81.5, avgWait: '1:10', avgHandle: '6:30' },
        { queue: 'Billing', offered: 680, answered: 630, abandoned: 50, sla: 92.4, avgWait: '0:32', avgHandle: '3:45' },
        { queue: 'Sales', offered: 540, answered: 510, abandoned: 30, sla: 95.1, avgWait: '0:22', avgHandle: '5:05' },
        { queue: 'Complaints', offered: 320, answered: 290, abandoned: 30, sla: 78.3, avgWait: '1:45', avgHandle: '8:20' },
      ],
      voicePct: 72,
      webchatPct: 28,
      kpi: { offered: last.offered, answered: last.answered, answerRate: last.answerRate, sla: last.sla, aht: last.avgHandleTime },
    }
  })(),
  2: (() => {
    const daily = buildQueueDays(280)
    const last = daily[daily.length - 1]
    return {
      daily,
      intraday: Array.from({ length: 18 }, (_, i) => ({
        time: `${String(7 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`,
        offered: rand(5, 35),
        answered: rand(4, 32),
      })),
      queues: [
        { queue: 'Customer Service', offered: 1120, answered: 1020, abandoned: 100, sla: 85.0, avgWait: '0:52', avgHandle: '3:55' },
        { queue: 'Returns', offered: 540, answered: 490, abandoned: 50, sla: 79.2, avgWait: '1:20', avgHandle: '4:40' },
        { queue: 'Online Orders', offered: 680, answered: 640, abandoned: 40, sla: 91.0, avgWait: '0:30', avgHandle: '3:10' },
      ],
      voicePct: 58,
      webchatPct: 42,
      kpi: { offered: last.offered, answered: last.answered, answerRate: last.answerRate, sla: last.sla, aht: last.avgHandleTime },
    }
  })(),
}

// ─── 2. AGENT PERFORMANCE ───────────────────────────────────────────────────
export interface AgentRow {
  agent: string
  callsHandled: number
  avgDuration: string
  holdTime: string
  talkTime: number
  holdTimeSec: number
  wrapTime: number
  csat: number
  transfers: number
}

export const agentPerformanceData: Record<number, {
  agents: AgentRow[]
  kpi: { activeAgents: number; totalCalls: number; avgHandle: string; avgCsat: number; totalTransfers: number }
}> = {
  1: {
    agents: [
      { agent: 'Ama Owusu', callsHandled: 187, avgDuration: '4:32', holdTime: '0:48', talkTime: 272, holdTimeSec: 48, wrapTime: 42, csat: 4.7, transfers: 8 },
      { agent: 'Kofi Mensah', callsHandled: 163, avgDuration: '3:58', holdTime: '0:35', talkTime: 238, holdTimeSec: 35, wrapTime: 38, csat: 4.5, transfers: 12 },
      { agent: 'Abena Asante', callsHandled: 201, avgDuration: '4:12', holdTime: '0:52', talkTime: 252, holdTimeSec: 52, wrapTime: 45, csat: 4.8, transfers: 5 },
      { agent: 'Kwame Boateng', callsHandled: 144, avgDuration: '5:05', holdTime: '1:02', talkTime: 305, holdTimeSec: 62, wrapTime: 55, csat: 4.2, transfers: 18 },
      { agent: 'Efua Darko', callsHandled: 176, avgDuration: '3:44', holdTime: '0:28', talkTime: 224, holdTimeSec: 28, wrapTime: 32, csat: 4.6, transfers: 7 },
      { agent: 'Nana Appiah', callsHandled: 158, avgDuration: '4:20', holdTime: '0:44', talkTime: 260, holdTimeSec: 44, wrapTime: 40, csat: 4.4, transfers: 10 },
      { agent: 'Akosua Frimpong', callsHandled: 192, avgDuration: '3:55', holdTime: '0:38', talkTime: 235, holdTimeSec: 38, wrapTime: 36, csat: 4.9, transfers: 4 },
      { agent: 'Yaw Asiedu', callsHandled: 139, avgDuration: '4:48', holdTime: '0:58', talkTime: 288, holdTimeSec: 58, wrapTime: 50, csat: 4.1, transfers: 15 },
    ],
    kpi: { activeAgents: 8, totalCalls: 1360, avgHandle: '4:19', avgCsat: 4.5, totalTransfers: 79 },
  },
  2: {
    agents: [
      { agent: 'Sandra Mensah', callsHandled: 142, avgDuration: '3:50', holdTime: '0:40', talkTime: 230, holdTimeSec: 40, wrapTime: 35, csat: 4.6, transfers: 6 },
      { agent: 'Prince Osei', callsHandled: 118, avgDuration: '4:10', holdTime: '0:50', talkTime: 250, holdTimeSec: 50, wrapTime: 42, csat: 4.3, transfers: 9 },
      { agent: 'Diana Amoah', callsHandled: 155, avgDuration: '3:30', holdTime: '0:30', talkTime: 210, holdTimeSec: 30, wrapTime: 28, csat: 4.7, transfers: 4 },
      { agent: 'Bright Owusu', callsHandled: 130, avgDuration: '4:25', holdTime: '0:55', talkTime: 265, holdTimeSec: 55, wrapTime: 48, csat: 4.2, transfers: 11 },
    ],
    kpi: { activeAgents: 4, totalCalls: 545, avgHandle: '3:59', avgCsat: 4.5, totalTransfers: 30 },
  },
}

// ─── 3. PRODUCTIVITY SUMMARY ─────────────────────────────────────────────────
export interface ProductivityDayRow {
  date: string
  label: string
  ticketsOpened: number
  ticketsSolved: number
  outboundCalls: number
}

export interface ProductivityAgentRow {
  agent: string
  ticketsOpened: number
  ticketsSolved: number
  avgTalkTime: string
  avgWrapTime: string
  outboundCalls: number
}

export const productivityData: Record<number, {
  daily: ProductivityDayRow[]
  agents: ProductivityAgentRow[]
  kpi: { ticketsOpened: number; ticketsSolved: number; avgTalkTime: string; avgWrapTime: string; outboundCalls: number }
}> = {
  1: {
    daily: days.map(date => ({
      date,
      label: shortDate(date),
      ticketsOpened: jitter(48),
      ticketsSolved: jitter(44),
      outboundCalls: jitter(32),
    })),
    agents: [
      { agent: 'Ama Owusu', ticketsOpened: 52, ticketsSolved: 49, avgTalkTime: '4:32', avgWrapTime: '0:42', outboundCalls: 28 },
      { agent: 'Kofi Mensah', ticketsOpened: 44, ticketsSolved: 40, avgTalkTime: '3:58', avgWrapTime: '0:38', outboundCalls: 22 },
      { agent: 'Abena Asante', ticketsOpened: 60, ticketsSolved: 58, avgTalkTime: '4:12', avgWrapTime: '0:45', outboundCalls: 35 },
      { agent: 'Kwame Boateng', ticketsOpened: 38, ticketsSolved: 34, avgTalkTime: '5:05', avgWrapTime: '0:55', outboundCalls: 18 },
      { agent: 'Efua Darko', ticketsOpened: 50, ticketsSolved: 47, avgTalkTime: '3:44', avgWrapTime: '0:32', outboundCalls: 30 },
      { agent: 'Nana Appiah', ticketsOpened: 45, ticketsSolved: 42, avgTalkTime: '4:20', avgWrapTime: '0:40', outboundCalls: 25 },
    ],
    kpi: { ticketsOpened: 289, ticketsSolved: 270, avgTalkTime: '4:19', avgWrapTime: '0:42', outboundCalls: 158 },
  },
  2: {
    daily: days.map(date => ({
      date,
      label: shortDate(date),
      ticketsOpened: jitter(30),
      ticketsSolved: jitter(27),
      outboundCalls: jitter(18),
    })),
    agents: [
      { agent: 'Sandra Mensah', ticketsOpened: 38, ticketsSolved: 35, avgTalkTime: '3:50', avgWrapTime: '0:35', outboundCalls: 20 },
      { agent: 'Prince Osei', ticketsOpened: 30, ticketsSolved: 28, avgTalkTime: '4:10', avgWrapTime: '0:42', outboundCalls: 15 },
      { agent: 'Diana Amoah', ticketsOpened: 42, ticketsSolved: 40, avgTalkTime: '3:30', avgWrapTime: '0:28', outboundCalls: 24 },
    ],
    kpi: { ticketsOpened: 110, ticketsSolved: 103, avgTalkTime: '3:50', avgWrapTime: '0:35', outboundCalls: 59 },
  },
}

// ─── 4. CONVERSATIONS ────────────────────────────────────────────────────────
export interface ConversationRow {
  id: string
  dateTime: string
  agent: string
  channel: string
  duration: string
  aiSummary: string
  sentiment: 'Positive' | 'Neutral' | 'Negative'
  csat: number
}

export interface ConversationDayRow {
  date: string
  label: string
  avgCsat: number
  positive: number
  neutral: number
  negative: number
}

const channels = ['Voice', 'WhatsApp', 'Email', 'SMS', 'Webchat']
const sentiments: ConversationRow['sentiment'][] = ['Positive', 'Neutral', 'Negative']
const summaries = [
  'Customer enquired about account balance and transaction history. Issue resolved.',
  'Technical issue with login access. Escalated to IT support team.',
  'Billing dispute raised. Credit of $45 applied to account.',
  'New product enquiry. Customer provided with product information and pricing.',
  'Complaint about delivery delay. Apology issued, refund processed.',
  'Agent assisted with password reset and account verification.',
  'Customer requested callback regarding claim status update.',
  'Outbound call for renewal reminder. Customer agreed to renew.',
]

const gp_agents = ['Ama Owusu', 'Kofi Mensah', 'Abena Asante', 'Kwame Boateng', 'Efua Darko']

function buildConversations(tenantId: number): ConversationRow[] {
  const agents = tenantId === 1 ? gp_agents : ['Sandra Mensah', 'Prince Osei', 'Diana Amoah']
  const rows: ConversationRow[] = []
  for (let i = 0; i < 80; i++) {
    const d = new Date()
    d.setDate(d.getDate() - Math.floor(Math.random() * 14))
    d.setHours(rand(8, 17), rand(0, 59))
    const sentiment = sentiments[Math.random() < 0.55 ? 0 : Math.random() < 0.7 ? 1 : 2]
    rows.push({
      id: `CONV-${1000 + i}`,
      dateTime: d.toISOString(),
      agent: agents[rand(0, agents.length - 1)],
      channel: channels[rand(0, channels.length - 1)],
      duration: `${rand(1, 12)}:${String(rand(0, 59)).padStart(2, '0')}`,
      aiSummary: summaries[rand(0, summaries.length - 1)],
      sentiment,
      csat: sentiment === 'Positive' ? rand(40, 50) / 10 : sentiment === 'Neutral' ? rand(30, 39) / 10 : rand(15, 29) / 10,
    })
  }
  return rows.sort((a, b) => b.dateTime.localeCompare(a.dateTime))
}

export const conversationsData: Record<number, {
  conversations: ConversationRow[]
  daily: ConversationDayRow[]
  kpi: { total: number; avgCsat: number; positivePct: number; negativePct: number }
  sentimentDist: { name: string; value: number; color: string }[]
}> = {
  1: (() => {
    const convs = buildConversations(1)
    const pos = convs.filter(c => c.sentiment === 'Positive').length
    const neg = convs.filter(c => c.sentiment === 'Negative').length
    const neu = convs.filter(c => c.sentiment === 'Neutral').length
    const avgCsat = parseFloat((convs.reduce((s, c) => s + c.csat, 0) / convs.length).toFixed(1))
    return {
      conversations: convs,
      daily: days.slice(-14).map(date => ({
        date,
        label: shortDate(date),
        avgCsat: parseFloat((3.8 + Math.random() * 1.0).toFixed(1)),
        positive: rand(20, 40),
        neutral: rand(8, 18),
        negative: rand(2, 10),
      })),
      kpi: { total: convs.length, avgCsat, positivePct: Math.round((pos / convs.length) * 100), negativePct: Math.round((neg / convs.length) * 100) },
      sentimentDist: [
        { name: 'Positive', value: pos, color: '#22c55e' },
        { name: 'Neutral', value: neu, color: '#f59e0b' },
        { name: 'Negative', value: neg, color: '#ef4444' },
      ],
    }
  })(),
  2: (() => {
    const convs = buildConversations(2)
    const pos = convs.filter(c => c.sentiment === 'Positive').length
    const neg = convs.filter(c => c.sentiment === 'Negative').length
    const neu = convs.filter(c => c.sentiment === 'Neutral').length
    const avgCsat = parseFloat((convs.reduce((s, c) => s + c.csat, 0) / convs.length).toFixed(1))
    return {
      conversations: convs,
      daily: days.slice(-14).map(date => ({
        date,
        label: shortDate(date),
        avgCsat: parseFloat((3.5 + Math.random() * 1.2).toFixed(1)),
        positive: rand(12, 28),
        neutral: rand(5, 12),
        negative: rand(1, 6),
      })),
      kpi: { total: convs.length, avgCsat, positivePct: Math.round((pos / convs.length) * 100), negativePct: Math.round((neg / convs.length) * 100) },
      sentimentDist: [
        { name: 'Positive', value: pos, color: '#22c55e' },
        { name: 'Neutral', value: neu, color: '#f59e0b' },
        { name: 'Negative', value: neg, color: '#ef4444' },
      ],
    }
  })(),
}

// ─── 5. DISPOSITIONS ─────────────────────────────────────────────────────────
export interface DispositionBubble {
  name: string
  value: number
  x: number
  y: number
}

export interface DispositionDayRow {
  category1: string
  category2: string
  [day: string]: string | number
  total: number
}

export const dispositionsData: Record<number, {
  bubbles: DispositionBubble[]
  inboundCategories: { name: string; count: number }[]
  retailerInbound: { name: string; inbound: number; outbound: number }[]
  dayMatrix: { category: string; [k: string]: string | number }[]
  kpi: { total: number; topCategory: string; callbacks: number; dnc: number }
}> = {
  1: {
    bubbles: [
      { name: 'Enquiry', value: 480, x: 200, y: 200 },
      { name: 'Complaint', value: 210, x: 350, y: 150 },
      { name: 'Callback', value: 320, x: 150, y: 350 },
      { name: 'DNC', value: 88, x: 420, y: 280 },
      { name: 'Sale', value: 540, x: 280, y: 100 },
      { name: 'Transfer', value: 165, x: 100, y: 200 },
      { name: 'Info', value: 290, x: 380, y: 380 },
      { name: 'No Answer', value: 390, x: 230, y: 300 },
    ],
    inboundCategories: [
      { name: 'Account', count: 480 },
      { name: 'Stake', count: 320 },
      { name: 'Withdrawal', count: 290 },
      { name: 'Deposit', count: 260 },
      { name: 'Bonus', count: 210 },
      { name: 'Technical', count: 165 },
    ],
    retailerInbound: [
      { name: 'Retailer A', inbound: 142, outbound: 88 },
      { name: 'Retailer B', inbound: 98, outbound: 65 },
      { name: 'Retailer C', inbound: 120, outbound: 72 },
      { name: 'Retailer D', inbound: 75, outbound: 40 },
      { name: 'Retailer E', inbound: 60, outbound: 35 },
    ],
    dayMatrix: days.slice(-7).map(date => ({
      category: shortDate(date),
      Enquiry: rand(20, 40),
      Complaint: rand(5, 18),
      Callback: rand(10, 25),
      DNC: rand(1, 8),
      Sale: rand(15, 35),
      Total: rand(60, 120),
    })),
    kpi: { total: 2482, topCategory: 'Sale', callbacks: 320, dnc: 88 },
  },
  2: {
    bubbles: [
      { name: 'Returns', value: 380, x: 200, y: 200 },
      { name: 'Enquiry', value: 320, x: 340, y: 140 },
      { name: 'Delivery', value: 260, x: 160, y: 320 },
      { name: 'Refund', value: 190, x: 400, y: 260 },
      { name: 'Exchange', value: 140, x: 260, y: 360 },
      { name: 'Complaint', value: 120, x: 100, y: 180 },
    ],
    inboundCategories: [
      { name: 'Returns', count: 380 },
      { name: 'General', count: 320 },
      { name: 'Delivery', count: 260 },
      { name: 'Refund', count: 190 },
      { name: 'Exchange', count: 140 },
      { name: 'Complaint', count: 120 },
    ],
    retailerInbound: [
      { name: 'Store A', inbound: 88, outbound: 45 },
      { name: 'Store B', inbound: 72, outbound: 38 },
      { name: 'Store C', inbound: 65, outbound: 30 },
    ],
    dayMatrix: days.slice(-7).map(date => ({
      category: shortDate(date),
      Returns: rand(12, 28),
      Enquiry: rand(8, 22),
      Delivery: rand(6, 18),
      Refund: rand(4, 12),
      Total: rand(35, 75),
    })),
    kpi: { total: 1410, topCategory: 'Returns', callbacks: 155, dnc: 42 },
  },
}

// ─── 6. INTERVAL REPORTS ────────────────────────────────────────────────────
export interface IntervalBucketRow {
  time: string
  offered: number
  answered: number
  abandoned: number
  sla: number
  avgWait: string
  avgHandle: string
}

export const intervalData: Record<number, {
  buckets: IntervalBucketRow[]
  kpi: { offered: number; answered: number; answerRate: number; sla: number; aht: number }
}> = {
  1: {
    buckets: Array.from({ length: 10 }, (_, i) => {
      const offered = jitter(55)
      const answered = Math.round(offered * (0.83 + Math.random() * 0.13))
      return {
        time: `${String(8 + i).padStart(2, '0')}:00`,
        offered,
        answered,
        abandoned: offered - answered,
        sla: parseFloat((78 + Math.random() * 18).toFixed(1)),
        avgWait: `0:${rand(20, 90)}`,
        avgHandle: `${rand(3, 7)}:${String(rand(0, 59)).padStart(2, '0')}`,
      }
    }),
    kpi: { offered: 498, answered: 430, answerRate: 86.3, sla: 84.1, aht: 265 },
  },
  2: {
    buckets: Array.from({ length: 10 }, (_, i) => {
      const offered = jitter(35)
      const answered = Math.round(offered * (0.80 + Math.random() * 0.15))
      return {
        time: `${String(8 + i).padStart(2, '0')}:00`,
        offered,
        answered,
        abandoned: offered - answered,
        sla: parseFloat((75 + Math.random() * 20).toFixed(1)),
        avgWait: `0:${rand(25, 95)}`,
        avgHandle: `${rand(3, 6)}:${String(rand(0, 59)).padStart(2, '0')}`,
      }
    }),
    kpi: { offered: 312, answered: 268, answerRate: 85.9, sla: 82.4, aht: 248 },
  },
}

// ─── 7. CASES ─────────────────────────────────────────────────────────────
export interface CaseRow {
  id: string
  dateCreated: string
  status: 'Open' | 'Resolved' | 'Pending'
  resolutionTime: string
  firstResponseTime: string
  assignedAgent: string
  subject: string
}

export interface CasesDayRow {
  date: string
  label: string
  volume: number
  avgResolution: number
}

function buildCases(tenantId: number): CaseRow[] {
  const agents = tenantId === 1 ? gp_agents : ['Sandra Mensah', 'Prince Osei', 'Diana Amoah']
  const subjects = [
    'Account access issue', 'Payment not processed', 'Missing refund', 'Technical error', 'Wrong item received', 'Billing discrepancy', 'Account upgrade request', 'Password reset issue',
  ]
  const statuses: CaseRow['status'][] = ['Open', 'Resolved', 'Pending']
  return Array.from({ length: 60 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - rand(0, 29))
    const status = statuses[Math.random() < 0.5 ? 1 : Math.random() < 0.6 ? 0 : 2]
    return {
      id: `CASE-${2000 + i}`,
      dateCreated: d.toISOString().split('T')[0],
      status,
      resolutionTime: status === 'Resolved' ? `${rand(1, 72)}h ${rand(0, 59)}m` : '-',
      firstResponseTime: `${rand(0, 4)}h ${rand(1, 59)}m`,
      assignedAgent: agents[rand(0, agents.length - 1)],
      subject: subjects[rand(0, subjects.length - 1)],
    }
  }).sort((a, b) => b.dateCreated.localeCompare(a.dateCreated))
}

export const casesData: Record<number, {
  cases: CaseRow[]
  daily: CasesDayRow[]
  kpi: { total: number; open: number; resolved: number; avgResolutionHrs: number; avgFirstResponseHrs: number }
}> = {
  1: (() => {
    const cases = buildCases(1)
    const resolved = cases.filter(c => c.status === 'Resolved').length
    const open = cases.filter(c => c.status === 'Open').length
    return {
      cases,
      daily: days.slice(-14).map(date => ({ date, label: shortDate(date), volume: rand(3, 12), avgResolution: rand(4, 24) })),
      kpi: { total: cases.length, open, resolved, avgResolutionHrs: rand(6, 18), avgFirstResponseHrs: rand(1, 4) },
    }
  })(),
  2: (() => {
    const cases = buildCases(2)
    const resolved = cases.filter(c => c.status === 'Resolved').length
    const open = cases.filter(c => c.status === 'Open').length
    return {
      cases,
      daily: days.slice(-14).map(date => ({ date, label: shortDate(date), volume: rand(2, 8), avgResolution: rand(5, 20) })),
      kpi: { total: cases.length, open, resolved, avgResolutionHrs: rand(8, 20), avgFirstResponseHrs: rand(1, 5) },
    }
  })(),
}

// ─── 8. RESPONSE TIMES ───────────────────────────────────────────────────────
export interface ResponseTimeRow {
  channel: string
  avgResponseTime: string
  avgResponseSec: number
  volume: number
  trend: number
}

export interface ResponseTimeDayRow {
  label: string
  email: number
  whatsapp: number
  sms: number
  social: number
  webchat: number
}

export const responseTimesData: Record<number, {
  byChannel: ResponseTimeRow[]
  daily: ResponseTimeDayRow[]
  matrix: { channel: string; [period: string]: string | number }[]
  kpi: { overall: string; email: string; whatsapp: string; sms: string; social: string; webchat: string }
}> = {
  1: {
    byChannel: [
      { channel: 'Email', avgResponseTime: '4h 12m', avgResponseSec: 15120, volume: 580, trend: -8 },
      { channel: 'WhatsApp', avgResponseTime: '0h 08m', avgResponseSec: 480, volume: 920, trend: 5 },
      { channel: 'SMS', avgResponseTime: '0h 15m', avgResponseSec: 900, volume: 340, trend: -3 },
      { channel: 'Social', avgResponseTime: '2h 30m', avgResponseSec: 9000, volume: 210, trend: 12 },
      { channel: 'Webchat', avgResponseTime: '0h 03m', avgResponseSec: 180, volume: 750, trend: -2 },
    ],
    daily: days.slice(-7).map(date => ({
      label: shortDate(date),
      email: rand(200, 360),
      whatsapp: rand(5, 15),
      sms: rand(10, 25),
      social: rand(90, 180),
      webchat: rand(2, 8),
    })),
    matrix: [
      { channel: 'Email', 'Week 1': '4h 30m', 'Week 2': '4h 15m', 'Week 3': '4h 05m', 'Week 4': '4h 12m' },
      { channel: 'WhatsApp', 'Week 1': '0h 10m', 'Week 2': '0h 09m', 'Week 3': '0h 08m', 'Week 4': '0h 08m' },
      { channel: 'SMS', 'Week 1': '0h 18m', 'Week 2': '0h 16m', 'Week 3': '0h 14m', 'Week 4': '0h 15m' },
      { channel: 'Social', 'Week 1': '2h 10m', 'Week 2': '2h 25m', 'Week 3': '2h 40m', 'Week 4': '2h 30m' },
      { channel: 'Webchat', 'Week 1': '0h 04m', 'Week 2': '0h 03m', 'Week 3': '0h 03m', 'Week 4': '0h 03m' },
    ],
    kpi: { overall: '1h 26m', email: '4h 12m', whatsapp: '0h 08m', sms: '0h 15m', social: '2h 30m', webchat: '0h 03m' },
  },
  2: {
    byChannel: [
      { channel: 'Email', avgResponseTime: '5h 20m', avgResponseSec: 19200, volume: 380, trend: 10 },
      { channel: 'WhatsApp', avgResponseTime: '0h 12m', avgResponseSec: 720, volume: 540, trend: -5 },
      { channel: 'SMS', avgResponseTime: '0h 20m', avgResponseSec: 1200, volume: 220, trend: 2 },
      { channel: 'Social', avgResponseTime: '3h 00m', avgResponseSec: 10800, volume: 150, trend: 8 },
      { channel: 'Webchat', avgResponseTime: '0h 05m', avgResponseSec: 300, volume: 480, trend: -4 },
    ],
    daily: days.slice(-7).map(date => ({
      label: shortDate(date),
      email: rand(250, 400),
      whatsapp: rand(8, 20),
      sms: rand(15, 30),
      social: rand(120, 220),
      webchat: rand(3, 10),
    })),
    matrix: [
      { channel: 'Email', 'Week 1': '5h 45m', 'Week 2': '5h 30m', 'Week 3': '5h 10m', 'Week 4': '5h 20m' },
      { channel: 'WhatsApp', 'Week 1': '0h 14m', 'Week 2': '0h 13m', 'Week 3': '0h 11m', 'Week 4': '0h 12m' },
      { channel: 'SMS', 'Week 1': '0h 22m', 'Week 2': '0h 21m', 'Week 3': '0h 18m', 'Week 4': '0h 20m' },
      { channel: 'Social', 'Week 1': '2h 50m', 'Week 2': '3h 05m', 'Week 3': '3h 10m', 'Week 4': '3h 00m' },
      { channel: 'Webchat', 'Week 1': '0h 06m', 'Week 2': '0h 05m', 'Week 3': '0h 05m', 'Week 4': '0h 05m' },
    ],
    kpi: { overall: '1h 51m', email: '5h 20m', whatsapp: '0h 12m', sms: '0h 20m', social: '3h 00m', webchat: '0h 05m' },
  },
}

// ─── CRON TRIGGERS ──────────────────────────────────────────────────────────
export interface CronTrigger {
  id: number
  tenantId: number
  triggerTime: string
  frequency: 'daily' | 'hourly' | 'weekly' | 'monthly'
  dataPeriod: 'today' | 'yesterday' | 'last_7_days' | 'last_30_days'
  selectedEndpoints: string[]
  lastRunAt: string | null
  enabled: boolean
}

export const cronTriggers: CronTrigger[] = [
  {
    id: 1, tenantId: 1, triggerTime: '06:00', frequency: 'daily', dataPeriod: 'yesterday',
    selectedEndpoints: ['queue_performance', 'user_productivity', 'agent_kpi_productivity', 'conversation_history', 'summary_productivity'],
    lastRunAt: '2026-04-09T06:00:12Z', enabled: true,
  },
  {
    id: 2, tenantId: 1, triggerTime: '06:15', frequency: 'daily', dataPeriod: 'last_7_days',
    selectedEndpoints: ['response_times', 'case_summary'],
    lastRunAt: '2026-04-09T06:15:08Z', enabled: true,
  },
  {
    id: 3, tenantId: 2, triggerTime: '05:30', frequency: 'daily', dataPeriod: 'yesterday',
    selectedEndpoints: ['queue_performance', 'summary_productivity', 'case_summary', 'response_times', 'summary_productivity'],
    lastRunAt: '2026-04-09T05:30:22Z', enabled: true,
  },
]

// ─── CRON RUNS (SYNC LOGS) ───────────────────────────────────────────────────
export interface CronRun {
  id: number
  tenantId: number
  tenantName: string
  endpoints: string[]
  startedAt: string
  endedAt: string
  status: 'success' | 'partial' | 'error'
  recordsInserted: number
  errorMessage?: string
}

export const cronRuns: CronRun[] = [
  { id: 1, tenantId: 1, tenantName: 'Game Park Limited', endpoints: ['queue_performance', 'user_productivity', 'agent_kpi_productivity', 'conversation_history', 'summary_productivity'], startedAt: '2026-04-09T06:00:12Z', endedAt: '2026-04-09T06:01:48Z', status: 'success', recordsInserted: 1842 },
  { id: 2, tenantId: 1, tenantName: 'Game Park Limited', endpoints: ['response_times', 'case_summary'], startedAt: '2026-04-09T06:15:08Z', endedAt: '2026-04-09T06:15:55Z', status: 'success', recordsInserted: 420 },
  { id: 3, tenantId: 2, tenantName: 'Retailer Co', endpoints: ['queue_performance', 'summary_productivity', 'case_summary', 'response_times'], startedAt: '2026-04-09T05:30:22Z', endedAt: '2026-04-09T05:31:34Z', status: 'success', recordsInserted: 1104 },
  { id: 4, tenantId: 1, tenantName: 'Game Park Limited', endpoints: ['queue_performance', 'user_productivity', 'agent_kpi_productivity', 'conversation_history', 'summary_productivity'], startedAt: '2026-04-08T06:00:10Z', endedAt: '2026-04-08T06:01:52Z', status: 'success', recordsInserted: 1776 },
  { id: 5, tenantId: 2, tenantName: 'Retailer Co', endpoints: ['queue_performance', 'summary_productivity', 'case_summary', 'response_times'], startedAt: '2026-04-08T05:30:18Z', endedAt: '2026-04-08T05:31:02Z', status: 'partial', recordsInserted: 850, errorMessage: 'response_times endpoint returned 504 timeout' },
  { id: 6, tenantId: 1, tenantName: 'Game Park Limited', endpoints: ['queue_performance'], startedAt: '2026-04-07T06:00:05Z', endedAt: '2026-04-07T06:00:18Z', status: 'error', recordsInserted: 0, errorMessage: 'Authentication failed: access-token expired' },
  { id: 7, tenantId: 1, tenantName: 'Game Park Limited', endpoints: ['queue_performance', 'user_productivity', 'agent_kpi_productivity', 'conversation_history', 'summary_productivity'], startedAt: '2026-04-07T08:00:00Z', endedAt: '2026-04-07T08:01:44Z', status: 'success', recordsInserted: 1690 },
  { id: 8, tenantId: 2, tenantName: 'Retailer Co', endpoints: ['queue_performance', 'summary_productivity', 'case_summary', 'response_times'], startedAt: '2026-04-07T05:30:15Z', endedAt: '2026-04-07T05:31:28Z', status: 'success', recordsInserted: 1068 },
]

// ─── MOCK API FETCHERS ───────────────────────────────────────────────────────
const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

export async function fetchQueuePerformance(tenantId: number) {
  await delay(400)
  return queuePerformanceData[tenantId] ?? queuePerformanceData[1]
}
export async function fetchAgentPerformance(tenantId: number) {
  await delay(350)
  return agentPerformanceData[tenantId] ?? agentPerformanceData[1]
}
export async function fetchProductivity(tenantId: number) {
  await delay(380)
  return productivityData[tenantId] ?? productivityData[1]
}
export async function fetchConversations(tenantId: number) {
  await delay(420)
  return conversationsData[tenantId] ?? conversationsData[1]
}
export async function fetchDispositions(tenantId: number) {
  await delay(360)
  return dispositionsData[tenantId] ?? dispositionsData[1]
}
export async function fetchIntervalData(tenantId: number) {
  await delay(340)
  return intervalData[tenantId] ?? intervalData[1]
}
export async function fetchCases(tenantId: number) {
  await delay(390)
  return casesData[tenantId] ?? casesData[1]
}
export async function fetchResponseTimes(tenantId: number) {
  await delay(360)
  return responseTimesData[tenantId] ?? responseTimesData[1]
}
export async function fetchTenants() {
  await delay(300)
  return tenants
}
export async function fetchTenant(id: number) {
  await delay(250)
  return tenants.find(t => t.id === id) ?? null
}
export async function fetchCronTriggers(tenantId: number) {
  await delay(280)
  return cronTriggers.filter(t => t.tenantId === tenantId)
}
export async function fetchCronRuns() {
  await delay(300)
  return cronRuns
}
export async function fetchReportPermissions(tenantId: number) {
  await delay(250)
  return reportPermissions[tenantId] ?? Object.fromEntries(Object.keys(reportPermissions[1]).map(k => [k, false]))
}
