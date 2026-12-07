
import { NavLink, Outlet } from 'react-router-dom'

const navItems = [
  {
    to: '/jobs/dashboard',
    label: 'HR Dashboard',
    icon: '▦',
  },
  {
    to: '/jobs/create',
    label: 'Create Job',
    icon: '＋',
  },
  {
    to: '/jobs/list',
    label: 'Job List',
    icon: '▤',
  },
  {
    to: '/jobs/search',
    label: 'Job Search',
    icon: '⌕',
  },
  {
    to: '/jobs/discover',
    label: 'Discover Jobs',
    icon: '◎',
  },
  {
    to: '/jobs/eligible',
    label: 'Eligible Jobs',
    icon: '✓',
  },
  {
    to: '/jobs/applicants',
    label: 'Applicants',
    icon: '♙',
  },
]

function JobsLayout() {
  return (
    <div className="min-h-screen bg-[#FAF9FF] lg:flex lg:h-dvh lg:min-h-0 lg:overflow-hidden">

      {/* Sidebar */}
      <aside className="flex w-full flex-col bg-[#4C1D95] text-white lg:h-dvh lg:w-64 lg:shrink-0 lg:overflow-hidden">

        {/* Logo - Fixed */}
        <div className="shrink-0 border-b border-purple-700 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-2xl font-bold text-[#5B21B6] shadow-sm">
              T
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-wide">
                TPP Portal
              </h1>
              <p className="text-xs text-purple-200">
                HR Management
              </p>
            </div>
          </div>
        </div>

        {/* Navigation - Independently Scrollable */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">

          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-purple-300">
            Workspace
          </p>

          <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">

            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/jobs/dashboard'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-[#EDE9FE] text-[#4C1D95] shadow-md'
                      : 'text-purple-100 hover:bg-purple-800 hover:text-white'
                  }`
                }
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xl">
                  {item.icon}
                </span>

                <span>{item.label}</span>
              </NavLink>
            ))}

          </nav>
        </div>

        {/* Bottom Profile - Fixed */}
        <div className="mt-auto shrink-0 border-t border-purple-700 p-4">

          <div className="mb-4 flex items-center gap-3 rounded-xl bg-purple-800/60 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C4B5FD] font-bold text-[#4C1D95]">
              HR
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                HR Manager
              </p>
              <p className="text-xs text-purple-200">
                Administrator
              </p>
            </div>
          </div>

          <p className="text-center text-xs text-purple-300">
            © 2026 TPP Platform
          </p>

        </div>
      </aside>

      {/* Main Content - Independently Scrollable */}
      <main className="min-w-0 flex-1 lg:h-dvh lg:min-h-0 lg:overflow-y-auto">

        {/* Top Header */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-purple-100 bg-white/90 px-5 py-4 backdrop-blur-md sm:px-8">

          <div>
            <h2 className="text-lg font-bold text-[#4C1D95]">
              Job Management
            </h2>
            <p className="text-xs text-slate-500">
              Manage jobs and recruitment activities
            </p>
          </div>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EDE9FE] font-semibold text-[#5B21B6]">
            HR
          </div>

        </header>

        {/* Page Content */}
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>

      </main>

    </div>
  )
}

export default JobsLayout
