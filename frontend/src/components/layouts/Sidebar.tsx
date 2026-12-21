
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'

const menuItems = [
  { name: 'Dashboard', path: '/dashboard', icon: '🏠', roles: ['TPO', 'HR', 'Student'] },
  { name: 'College Management', path: '/tpo/college', icon: '🏫', roles: ['TPO'] },
  { name: 'Student Management', path: '/tpo/students', icon: '🎓', roles: ['TPO'] },
  { name: 'College Jobs & Placements', path: '/tpo/college-jobs', icon: '📊', roles: ['TPO'] },
  { name: 'HR Connections', path: '/tpo/hr-connections', icon: '🤝', roles: ['TPO'] },
  { name: 'Events & Workshops', path: '/events', icon: '📅', roles: ['TPO'] },
  { name: 'Career Opportunities', path: '/careers', icon: '💼', roles: ['TPO', 'HR'] },
  { name: 'Live Industry Projects', path: '/live-projects', icon: '🚀', roles: ['TPO', 'HR', 'Student'] },
  { name: 'Notifications', path: '/notifications', icon: '🔔', roles: ['TPO', 'HR', 'Student', 'Provider', 'PlatformAdmin'] },
  { name: 'Student Job Opportunities', path: '/student/jobs', icon: '💼', roles: ['Student'] },
  { name: 'College Events', path: '/student/events', icon: '📅', roles: ['Student'] },
  { name: 'My Interviews', path: '/student/interviews', icon: '🎤', roles: ['Student'] },
  { name: 'Interview Management', path: '/tpo-interview-list.html', icon: '🎤', roles: ['TPO'] },
  { name: 'Student Profile', path: '/student/profile', icon: '👤', roles: ['Student'] },
  { name: 'Placement Team', path: '/tpo/placement-team', icon: '👥', roles: ['TPO'] },
  { name: 'Platform Admin', path: '/admin', icon: '🛡️', roles: ['PlatformAdmin'] },
  { name: 'Review Providers', path: '/admin/providers', icon: '🤝', roles: ['PlatformAdmin'] },
  { name: 'Provider Dashboard', path: '/provider/dashboard', icon: '🏠', roles: ['Provider'] },
  { name: 'Provider Profile', path: '/provider/profile', icon: '🏢', roles: ['Provider'] },
  { name: 'Verification Status', path: '/provider/verification', icon: '🛡️', roles: ['Provider'] },
  { name: 'Opportunities', path: '/provider/opportunities', icon: '🎯', roles: ['Provider'] },
]

// Renders navigation links for the application's main sections.
function Sidebar() {
  const { user, signOut } = useAuth()
  const roleLabel = user?.role === 'PlatformAdmin' ? 'Platform Admin' : user?.role

  return (
    <aside className="w-full shrink-0 border-b border-slate-800 bg-slate-950 p-4 text-white md:sticky md:top-0 md:h-screen md:w-72 md:overflow-y-auto md:border-b-0 md:border-r md:p-6">
      <div className="mb-5 flex items-center gap-3 md:mb-7">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 text-lg font-extrabold shadow-lg shadow-blue-950/40">
          T
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight">TPP Portal</h1>
          <p className="text-xs text-slate-400">Training & Placement</p>
        </div>
      </div>

      <div className="mb-3 inline-flex rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300">
        {roleLabel}
      </div>

      <nav aria-label="Main navigation" className="flex flex-wrap gap-2 md:flex-col md:gap-1">
        {menuItems.filter((item) => user && item.roles.includes(user.role)).map((item) => item.path.endsWith('.html') ? (
          <a
            key={item.path}
            href={item.path}
            className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white md:w-full md:gap-3 md:px-3 md:py-3"
          >
            <span aria-hidden="true" className="w-5 text-center">{item.icon}</span>
            <span className="whitespace-nowrap">{item.name}</span>
          </a>
        ) : (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 md:w-full md:gap-3 md:px-3 md:py-3 ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-950/30'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <span aria-hidden="true" className="w-5 text-center">{item.icon}</span>
            <span className="whitespace-nowrap">{item.name}</span>
          </NavLink>
        ))}
      </nav>
      <button
        type="button"
        onClick={signOut}
        className="mt-4 flex w-full items-center gap-3 rounded-xl border border-slate-700 px-3 py-2.5 text-left text-sm font-medium text-slate-300 transition-colors hover:border-rose-900/70 hover:bg-rose-950/40 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 md:mt-8"
      >
        <span aria-hidden="true" className="w-5 text-center">↪</span>
        Sign out
      </button>
    </aside>
  )
}

export default Sidebar
