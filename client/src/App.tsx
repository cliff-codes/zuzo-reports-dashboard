
import { Switch, Route, Redirect } from 'wouter'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/layout/Layout'
import Login from './pages/Login'
import QueuePerformance from './pages/dashboard/QueuePerformance'
import AgentPerformance from './pages/dashboard/AgentPerformance'
import ProductivitySummary from './pages/dashboard/ProductivitySummary'
import Conversations from './pages/dashboard/Conversations'
import Dispositions from './pages/dashboard/Dispositions'
import IntervalReports from './pages/dashboard/IntervalReports'
import Cases from './pages/dashboard/Cases'
import ResponseTimes from './pages/dashboard/ResponseTimes'
import TenantsPage from './pages/admin/TenantsPage'
import TenantDetailPage from './pages/admin/TenantDetailPage'
import SyncLogsPage from './pages/admin/SyncLogsPage'
import CronConfigPage from './pages/admin/CronConfigPage'
import SettingsPage from './pages/Settings'
import type { ReportPermissions } from './lib/dummy-data'

const REPORT_ROUTES: [keyof ReportPermissions, string][] = [
  ['queuePerformance', '/dashboard/queue-performance'],
  ['agentPerformance', '/dashboard/agent-performance'],
  ['productivitySummary', '/dashboard/productivity'],
  ['conversations', '/dashboard/conversations'],
  ['dispositions', '/dashboard/dispositions'],
  ['intervalReports', '/dashboard/interval-reports'],
  ['cases', '/dashboard/cases'],
  ['responseTimes', '/dashboard/response-times'],
]

function getDefaultRoute(role: string, perms: ReportPermissions | null): string {
  if (role === 'super_admin') return '/admin/tenants'
  if (!perms) return '/settings'
  const first = REPORT_ROUTES.find(([key]) => perms[key])
  return first ? first[1] : '/settings'
}

function AppRoutes() {
  const { user, isLoading, activePermissions, isSignedIn, authError, logout } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-500 text-sm">Loading…</div>
      </div>
    )
  }

  if (!user) {
    if (isSignedIn && authError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-slate-900 text-lg font-semibold">Session validation failed</h2>
            <p className="text-slate-600 text-sm mt-2">
              Your sign-in succeeded, but the backend could not validate your session.
            </p>
            <p className="text-slate-500 text-xs mt-2">{authError}</p>
            <button
              type="button"
              onClick={logout}
              className="mt-4 w-full bg-slate-900 hover:bg-slate-800 text-white rounded-lg py-2 text-sm font-medium transition-colors"
            >
              Sign out and try again
            </button>
          </div>
        </div>
      )
    }

    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route><Redirect to="/login" /></Route>
      </Switch>
    )
  }

  const defaultRoute = getDefaultRoute(user.role, activePermissions)

  return (
    <Layout>
      <Switch>
        {/* Default redirect — always resolves to a real registered route */}
        <Route path="/">
          <Redirect to={defaultRoute} />
        </Route>
        <Route path="/login"><Redirect to="/" /></Route>

        {/* Settings — available to all authenticated users */}
        <Route path="/settings" component={SettingsPage} />

        {/* Dashboard routes — guarded by report permissions */}
        {activePermissions?.queuePerformance && (
          <Route path="/dashboard/queue-performance" component={QueuePerformance} />
        )}
        {activePermissions?.agentPerformance && (
          <Route path="/dashboard/agent-performance" component={AgentPerformance} />
        )}
        {activePermissions?.productivitySummary && (
          <Route path="/dashboard/productivity" component={ProductivitySummary} />
        )}
        {activePermissions?.conversations && (
          <Route path="/dashboard/conversations" component={Conversations} />
        )}
        {activePermissions?.dispositions && (
          <Route path="/dashboard/dispositions" component={Dispositions} />
        )}
        {activePermissions?.intervalReports && (
          <Route path="/dashboard/interval-reports" component={IntervalReports} />
        )}
        {activePermissions?.cases && (
          <Route path="/dashboard/cases" component={Cases} />
        )}
        {activePermissions?.responseTimes && (
          <Route path="/dashboard/response-times" component={ResponseTimes} />
        )}

        {/* Super-admin routes */}
        {user.role === 'super_admin' && (
          <>
            <Route path="/admin/tenants" component={TenantsPage} />
            <Route path="/admin/tenants/:id" component={TenantDetailPage} />
            <Route path="/admin/sync-logs" component={SyncLogsPage} />
            <Route path="/admin/cron-config" component={CronConfigPage} />
          </>
        )}

        {/* Fallback */}
        <Route>
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
            <p className="text-lg font-medium">Page not found</p>
            <p className="text-sm mt-1">The page you're looking for doesn't exist or you don't have access.</p>
          </div>
        </Route>
      </Switch>
    </Layout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
