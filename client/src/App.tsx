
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

function AppRoutes() {
  const { user, isLoading, activePermissions } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-500 text-sm">Loading…</div>
      </div>
    )
  }

  if (!user) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route><Redirect to="/login" /></Route>
      </Switch>
    )
  }

  return (
    <Layout>
      <Switch>
        {/* Default redirect */}
        <Route path="/">
          <Redirect to={activePermissions?.queuePerformance ? '/dashboard/queue-performance' : activePermissions?.agentPerformance ? '/dashboard/agent-performance' : user.role === 'super_admin' ? '/admin/tenants' : '/dashboard/queue-performance'} />
        </Route>
        <Route path="/login"><Redirect to="/" /></Route>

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
          <div className="p-8 text-slate-500">Page not found.</div>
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
