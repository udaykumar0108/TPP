
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

function ConnectionsLayout() {
  const { user } = useAuth()
  const navItems = user?.role === 'HR'
    ? [
        { name: 'College Directory', path: '/hr/connections' },
        { name: 'Received Requests', path: '/hr/connections/received' },
      ]
    : [
        { name: 'Company Directory', path: '/tpo/hr-connections' },
        { name: 'Sent Requests', path: '/tpo/hr-connections/sent' },
      ]

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b bg-white px-6 py-4 shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <h1 className="text-xl font-bold text-blue-700">
            TPP Platform
          </h1>

          <div className="flex flex-wrap gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </div>
        </div>
      </nav>

      <main>
        <Outlet />
      </main>
    </div>
  )
}

export default ConnectionsLayout
