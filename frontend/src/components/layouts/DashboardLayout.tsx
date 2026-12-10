
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import { useAuth } from '../../auth/useAuth'

// Provides a shared sidebar and page frame for nested dashboard routes.
function DashboardLayout() {
  const { user } = useAuth()
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row">
      <Sidebar />

      <main className="min-w-0 flex-1 p-4 md:p-6">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Training & Placement Portal
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {user?.fullName} · {user?.role}
            </p>
          </div>
        </header>

        <Outlet />
      </main>
    </div>
  )
}

export default DashboardLayout
