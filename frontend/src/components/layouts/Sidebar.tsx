
import { NavLink } from 'react-router-dom'

const menuItems = [
  { name: 'Dashboard', path: '/dashboard', icon: '🏠' },
  { name: 'College Management', path: '/tpo/college', icon: '🏫' },
  { name: 'Student Management', path: '/tpo/students', icon: '🎓' },
  { name: 'Events & Workshops', path: '/events', icon: '📅' },
  { name: 'Career Opportunities', path: '/careers', icon: '💼' },
  { name: 'Notifications', path: '/notifications', icon: '🔔' },

  {
  name: 'Student Profile',
  path: '/student/profile',
  icon: '👤',
},
  {
  name: 'Placement Team',
  path: '/tpo/placement-team',
  icon: '👥',
},
]

// Renders navigation links for the application's main sections.
function Sidebar() {
  return (
    <aside className="w-64 min-h-screen bg-slate-900 text-white p-5">
      <h1 className="text-2xl font-bold mb-2">TPP Portal</h1>
      <p className="text-slate-400 text-sm mb-8">
        Training & Placement Platform
      </p>

      <nav className="space-y-2">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 p-3 rounded-lg transition ${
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
    </aside>
  )
}

export default Sidebar
