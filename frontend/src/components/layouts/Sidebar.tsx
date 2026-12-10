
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
  { name: 'Notifications', path: '/notifications', icon: '🔔', roles: ['TPO', 'HR', 'Student'] },
  { name: 'Student Job Opportunities', path: '/student/jobs', icon: '💼', roles: ['Student'] },
  { name: 'Student Profile', path: '/student/profile', icon: '👤', roles: ['Student'] },
  { name: 'Placement Team', path: '/tpo/placement-team', icon: '👥', roles: ['TPO'] },
  { name: 'Platform Admin', path: '/admin', icon: '🛡️', roles: ['PlatformAdmin'] },
]

// Renders navigation links for the application's main sections.
function Sidebar() {
  const { user, signOut } = useAuth()
  return (
    <aside className="w-full shrink-0 bg-slate-900 p-4 text-white md:min-h-screen md:w-64 md:p-5">
      <h1 className="mb-2 text-2xl font-bold">TPP Portal</h1>
      <p className="mb-5 text-sm text-slate-400 md:mb-8">
        Training & Placement Platform
      </p>

      <nav className="flex flex-wrap gap-2 md:block md:space-y-2">
        {menuItems.filter((item) => user && item.roles.includes(user.role)).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-lg p-2 text-sm transition md:gap-3 md:p-3 md:text-base ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`
            }
          >
            <span>{item.icon}</span>
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>
      <button type="button" onClick={signOut} className="mt-4 w-full rounded-lg p-2 text-left text-sm text-slate-300 hover:bg-slate-800 md:mt-8 md:p-3 md:text-base">
        Sign out
      </button>
    </aside>
  )
}

export default Sidebar
