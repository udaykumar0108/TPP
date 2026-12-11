
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import { useAuth } from '../../auth/useAuth'

// Provides a shared sidebar and page frame for nested dashboard routes.
function DashboardLayout() {
  const { user } = useAuth()
  const initials = user?.fullName
    ?.split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 md:flex-row">
      <Sidebar />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <header className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                Training & Placement Platform
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Welcome back, <span className="font-semibold text-slate-800">{user?.fullName}</span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-800">
                {initials || 'U'}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{user?.fullName}</p>
                <p className="text-xs text-slate-500">
                  {user?.role === 'PlatformAdmin' ? 'Platform Admin' : user?.role}
                </p>
              </div>
            </div>
          </header>

          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default DashboardLayout
