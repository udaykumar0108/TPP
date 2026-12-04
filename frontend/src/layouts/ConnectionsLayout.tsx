
import { NavLink, Outlet } from 'react-router-dom'

function ConnectionsLayout() {
  const navItems = [
    { name: 'College Directory', path: '/colleges' },
    { name: 'Company Directory', path: '/companies' },
    { name: 'Sent Requests', path: '/connections/sent' },
    { name: 'Received Requests', path: '/connections/received' },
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
                  `rounded-lg px-4 py-2 text-sm font-semibold ${
                    isActive
                      ? 'bg-blue-600 text-white'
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
