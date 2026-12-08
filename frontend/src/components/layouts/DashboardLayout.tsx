
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

// Provides a shared sidebar and page frame for nested dashboard routes.
function DashboardLayout() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className="flex-1 min-w-0 p-6">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Training & Placement Portal
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage your placement activities
            </p>
          </div>
        </header>

        <Outlet />
      </main>
    </div>
  )
}

export default DashboardLayout
