import { useState } from 'react'
import { User, Palette, Bell, Shield, ChevronRight, Check } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { cn } from '../lib/utils'

type Section = 'profile' | 'display' | 'notifications' | 'security'

const sections: { id: Section; label: string; icon: React.ElementType; description: string }[] = [
  { id: 'profile', label: 'Profile', icon: User, description: 'Your account details' },
  { id: 'display', label: 'Display', icon: Palette, description: 'Date ranges and layout preferences' },
  { id: 'notifications', label: 'Notifications', icon: Bell, description: 'Sync alerts and report updates' },
  { id: 'security', label: 'Security', icon: Shield, description: 'Password and session settings' },
]

const DEFAULT_DATE_RANGE_KEY = 'zuzo_default_date_range'
const DEFAULT_COMPACT_KEY = 'zuzo_compact_tables'

function getStoredPref<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v !== null ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}

export default function SettingsPage() {
  const { user } = useAuth()
  const [active, setActive] = useState<Section>('profile')

  // Display prefs stored in localStorage
  const [defaultDateRange, setDefaultDateRange] = useState<string>(
    getStoredPref(DEFAULT_DATE_RANGE_KEY, 'last_7_days')
  )
  const [compactTables, setCompactTables] = useState<boolean>(
    getStoredPref(DEFAULT_COMPACT_KEY, false)
  )

  // Notification prefs (stored locally, no backend yet)
  const [syncFailAlerts, setSyncFailAlerts] = useState<boolean>(
    getStoredPref('zuzo_sync_fail_alerts', true)
  )
  const [weeklyDigest, setWeeklyDigest] = useState<boolean>(
    getStoredPref('zuzo_weekly_digest', false)
  )

  const [saved, setSaved] = useState(false)

  function savePrefs() {
    localStorage.setItem(DEFAULT_DATE_RANGE_KEY, JSON.stringify(defaultDateRange))
    localStorage.setItem(DEFAULT_COMPACT_KEY, JSON.stringify(compactTables))
    localStorage.setItem('zuzo_sync_fail_alerts', JSON.stringify(syncFailAlerts))
    localStorage.setItem('zuzo_weekly_digest', JSON.stringify(weeklyDigest))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const roleLabel: Record<string, string> = {
    super_admin: 'Super Admin',
    tenant_admin: 'Tenant Admin',
    tenant_user: 'Tenant User',
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900">Settings</h2>
        <p className="text-slate-500 text-sm mt-0.5">Manage your account and application preferences</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar nav */}
        <nav className="w-52 flex-shrink-0">
          <ul className="space-y-0.5">
            {sections.map(s => {
              const Icon = s.icon
              return (
                <li key={s.id}>
                  <button
                    onClick={() => setActive(s.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors text-left',
                      active === s.id
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate">{s.label}</p>
                    </div>
                    {active === s.id && <ChevronRight className="w-3.5 h-3.5 ml-auto flex-shrink-0" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Content panel */}
        <div className="flex-1 bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">

          {/* ── PROFILE ── */}
          {active === 'profile' && (
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Profile</h3>
                <p className="text-slate-500 text-sm mt-0.5">Your account information</p>
              </div>

              {/* Avatar + name */}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-2xl font-semibold">{user?.name.charAt(0)}</span>
                </div>
                <div>
                  <p className="text-slate-900 font-medium">{user?.name}</p>
                  <p className="text-slate-500 text-sm">{user?.email}</p>
                  <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                    {roleLabel[user?.role ?? ''] ?? user?.role}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Display Name</label>
                  <input
                    type="text"
                    defaultValue={user?.name}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    defaultValue={user?.email}
                    disabled
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-400 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="pt-2">
                <p className="text-xs text-slate-400">Email changes require contacting your Zuzo administrator.</p>
              </div>
            </div>
          )}

          {/* ── DISPLAY ── */}
          {active === 'display' && (
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Display Preferences</h3>
                <p className="text-slate-500 text-sm mt-0.5">Controls how reports and data are presented</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Default Date Range</label>
                <p className="text-slate-500 text-xs mb-3">Applied when opening a report page for the first time</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'today', label: 'Today' },
                    { value: 'yesterday', label: 'Yesterday' },
                    { value: 'last_7_days', label: 'Last 7 days' },
                    { value: 'last_30_days', label: 'Last 30 days' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setDefaultDateRange(opt.value)}
                      className={cn(
                        'flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm transition-colors',
                        defaultDateRange === opt.value
                          ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                      )}
                    >
                      {opt.label}
                      {defaultDateRange === opt.value && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between py-3 border-t border-slate-100">
                <div>
                  <p className="text-sm font-medium text-slate-700">Compact table rows</p>
                  <p className="text-xs text-slate-500 mt-0.5">Reduces row height in data tables for more data per screen</p>
                </div>
                <button
                  onClick={() => setCompactTables(v => !v)}
                  className={cn(
                    'relative w-10 h-5.5 rounded-full transition-colors flex-shrink-0',
                    compactTables ? 'bg-blue-600' : 'bg-slate-300'
                  )}
                  style={{ height: '22px', width: '40px' }}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform',
                      compactTables ? 'translate-x-5' : 'translate-x-0.5'
                    )}
                  />
                </button>
              </div>
            </div>
          )}

          {/* ── NOTIFICATIONS ── */}
          {active === 'notifications' && (
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Notifications</h3>
                <p className="text-slate-500 text-sm mt-0.5">Choose what alerts you receive</p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    label: 'Sync failure alerts',
                    description: 'Notify when a scheduled data sync fails or produces errors',
                    value: syncFailAlerts,
                    onChange: setSyncFailAlerts,
                  },
                  {
                    label: 'Weekly digest',
                    description: 'Receive a summary of report data every Monday morning',
                    value: weeklyDigest,
                    onChange: setWeeklyDigest,
                  },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-slate-700">{item.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                    </div>
                    <button
                      onClick={() => item.onChange(v => !v)}
                      className={cn(
                        'relative rounded-full transition-colors flex-shrink-0',
                        item.value ? 'bg-blue-600' : 'bg-slate-300'
                      )}
                      style={{ height: '22px', width: '40px' }}
                    >
                      <span
                        className={cn(
                          'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform',
                          item.value ? 'translate-x-5' : 'translate-x-0.5'
                        )}
                      />
                    </button>
                  </div>
                ))}
              </div>

              <p className="text-xs text-slate-400">
                Email delivery requires SMTP configuration by a Zuzo administrator. Preferences are saved locally until then.
              </p>
            </div>
          )}

          {/* ── SECURITY ── */}
          {active === 'security' && (
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Security</h3>
                <p className="text-slate-500 text-sm mt-0.5">Password and session management</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Active Sessions</p>
                    <p className="text-xs text-slate-500 mt-0.5">This browser session — signed in as {user?.email}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                    Active
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Save footer */}
          <div className="px-6 py-4 flex items-center justify-between bg-slate-50 rounded-b-xl">
            <p className={cn('text-sm transition-opacity', saved ? 'text-green-600 opacity-100' : 'opacity-0')}>
              <Check className="w-3.5 h-3.5 inline mr-1" />
              Preferences saved
            </p>
            <button
              onClick={savePrefs}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
