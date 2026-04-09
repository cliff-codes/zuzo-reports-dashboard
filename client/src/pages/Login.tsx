import { useState } from 'react'
import { useLocation } from 'wouter'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const [, navigate] = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const result = await login(email, password)
    setLoading(false)
    if (result.ok) {
      navigate('/')
    } else {
      setError(result.error ?? 'Login failed')
    }
  }

  const credentials = [
    { role: 'Super Admin', email: 'admin@zuzo.com', password: 'admin123' },
    { role: 'Tenant Admin (Game Park)', email: 'admin@gamepark.com', password: 'client123' },
    { role: 'Tenant Admin (Retailer Co)', email: 'admin@retailerco.com', password: 'client123' },
    { role: 'Tenant User', email: 'user@gamepark.com', password: 'user123' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo / Brand */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">Z</span>
            </div>
            <span className="text-white text-xl font-semibold">Zuzo Reports</span>
          </div>
          <p className="text-slate-400 text-sm">QContact Multi-Tenant Dashboard</p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-slate-900 text-lg font-semibold mb-6">Sign in to your account</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg py-2.5 text-sm font-medium transition-colors"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        </div>

        {/* Demo Credentials */}
        <div className="bg-white/10 rounded-xl p-4">
          <p className="text-slate-300 text-xs font-medium mb-3 uppercase tracking-wide">Demo Credentials</p>
          <div className="space-y-2">
            {credentials.map(c => (
              <button
                key={c.email}
                onClick={() => { setEmail(c.email); setPassword(c.password) }}
                className="w-full text-left bg-white/5 hover:bg-white/10 rounded-lg px-3 py-2 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-white text-xs font-medium">{c.role}</span>
                  <span className="text-slate-400 text-xs">{c.email}</span>
                </div>
              </button>
            ))}
          </div>
          <p className="text-slate-500 text-xs mt-2">Click any row to auto-fill credentials</p>
        </div>
      </div>
    </div>
  )
}
