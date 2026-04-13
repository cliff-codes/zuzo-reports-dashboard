import { Link, useLocation } from 'wouter'
import {
  BarChart2, Users, ClipboardList, MessageSquare, Tag,
  Clock, Ticket, Timer, Building2, ScrollText, Settings, ChevronRight,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { useAuth } from '../../context/AuthContext'

interface NavItem {
  label: string
  path: string
  icon: React.ElementType
  permKey?: keyof import('../../lib/dummy-data').ReportPermissions
  adminOnly?: boolean
}

const reportNavItems: NavItem[] = [
  { label: 'Queue Performance', path: '/dashboard/queue-performance', icon: BarChart2, permKey: 'queuePerformance' },
  { label: 'Agent Performance', path: '/dashboard/agent-performance', icon: Users, permKey: 'agentPerformance' },
  { label: 'Productivity', path: '/dashboard/productivity', icon: ClipboardList, permKey: 'productivitySummary' },
  { label: 'Conversations', path: '/dashboard/conversations', icon: MessageSquare, permKey: 'conversations' },
  { label: 'Dispositions', path: '/dashboard/dispositions', icon: Tag, permKey: 'dispositions' },
  { label: 'Interval Reports', path: '/dashboard/interval-reports', icon: Clock, permKey: 'intervalReports' },
  { label: 'Cases', path: '/dashboard/cases', icon: Ticket, permKey: 'cases' },
  { label: 'Response Times', path: '/dashboard/response-times', icon: Timer, permKey: 'responseTimes' },
]

const adminNavItems: NavItem[] = [
  { label: 'Tenants', path: '/admin/tenants', icon: Building2, adminOnly: true },
  { label: 'Cron Config', path: '/admin/cron-config', icon: Clock, adminOnly: true },
  { label: 'Sync Logs', path: '/admin/sync-logs', icon: ScrollText, adminOnly: true },
]

export default function Sidebar() {
  const [location] = useLocation()
  const { user, activePermissions } = useAuth()

  const visibleReports = reportNavItems.filter(item =>
    item.permKey ? activePermissions?.[item.permKey] : true
  )

  return (
    <aside className="w-56 flex-shrink-0 bg-slate-900 flex flex-col h-full">
      {/* Brand */}
      <div className="px-4 py-5 border-b border-slate-700/50">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-blue-500 flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-xs">Z</span>
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">Zuzo Reports</p>
            <p className="text-slate-400 text-xs leading-tight">Dashboard</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 scrollbar-thin">
        {/* Reports section */}
        <div className="px-3 mb-1">
          <p className="text-slate-500 text-xs font-medium uppercase tracking-wider px-2 mb-2">Reports</p>
          {visibleReports.length === 0 ? (
            <p className="text-slate-600 text-xs px-2 py-1">No reports enabled</p>
          ) : (
            <div className="space-y-0.5">
              {visibleReports.map(item => {
                const Icon = item.icon
                const active = location === item.path
                return (
                  <Link key={item.path} href={item.path}>
                    <a className={cn(
                      'flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm transition-colors group',
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    )}>
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{item.label}</span>
                      {active && <ChevronRight className="w-3 h-3 ml-auto flex-shrink-0" />}
                    </a>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Admin section */}
        {user?.role === 'super_admin' && (
          <div className="px-3 mt-4">
            <p className="text-slate-500 text-xs font-medium uppercase tracking-wider px-2 mb-2">Admin</p>
            <div className="space-y-0.5">
              {adminNavItems.map(item => {
                const Icon = item.icon
                const active = location.startsWith(item.path)
                return (
                  <Link key={item.path} href={item.path}>
                    <a className={cn(
                      'flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm transition-colors',
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    )}>
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{item.label}</span>
                      {active && <ChevronRight className="w-3 h-3 ml-auto flex-shrink-0" />}
                    </a>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Settings link */}
      <div className="px-3 pb-1">
        <Link href="/settings">
          <a className={cn(
            'flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm transition-colors',
            location === '/settings'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          )}>
            <Settings className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">Settings</span>
            {location === '/settings' && <ChevronRight className="w-3 h-3 ml-auto flex-shrink-0" />}
          </a>
        </Link>
      </div>

      {/* User info */}
      <div className="px-4 py-3 border-t border-slate-700/50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-slate-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-medium">{user?.name?.charAt(0)}</span>
          </div>
          <div className="min-w-0">
            <p className="text-white text-xs font-medium truncate">{user?.name}</p>
            <p className="text-slate-500 text-xs truncate capitalize">Role: {user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
