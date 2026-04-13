import { SignIn } from '@clerk/clerk-react'

export default function Login() {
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

        <div className="flex justify-center">
          <SignIn
            routing="virtual"
            fallbackRedirectUrl="/"
            appearance={{
              elements: {
                card: 'shadow-xl rounded-2xl',
              },
            }}
          />
        </div>
      </div>
    </div>
  )
}
