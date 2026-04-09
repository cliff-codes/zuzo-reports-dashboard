import type { ReactNode } from 'react'
import Sidebar from './Sidebar'
import TopNav from './TopNav'
import { useAuth } from '../../context/AuthContext'
import { tenants } from '../../lib/dummy-data'

export default function Layout({ children }: { children: ReactNode }) {
  const { user, activeTenantId } = useAuth()
  const activeTenant = tenants.find(t => t.id === activeTenantId)
  const isViewingAsTenant = user?.role === 'super_admin' && activeTenant

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Super-admin impersonation banner */}
        {isViewingAsTenant && (
          <div className="bg-amber-500 px-4 py-1.5 text-center text-sm text-white font-medium flex-shrink-0">
            Viewing as: <strong>{activeTenant.name}</strong> — you are in super-admin mode
          </div>
        )}
        <TopNav />
        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          {children}
        </main>
      </div>
    </div>
  )
}
