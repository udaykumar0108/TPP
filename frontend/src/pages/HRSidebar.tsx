
import './HRSidebar.css'
import LogoutButton from '../components/LogoutButton'
import { getAuthSession } from '../api/client'

type HRSidebarProps = {
  activePage:
    | 'dashboard'
    | 'company'
    | 'recruiters'
    | 'jobs'
    | 'colleges'
    | 'applications'
    | 'activity'
  className?: string
}

const menuItems = [
  {
    label: 'Dashboard',
    icon: 'DB',
    href: '/hr-dashboard.html',
    key: 'dashboard',
  },
  {
    label: 'Company Profile',
    icon: 'CP',
    href: '/company-profile.html',
    key: 'company',
  },
  {
    label: 'Recruiters',
    icon: 'RC',
    href: '/recruiter-management.html',
    key: 'recruiters',
  },
  {
    label: 'Job Management',
    icon: 'JB',
    href: '/careers',
    key: 'jobs',
  },
  {
    label: 'Live Projects',
    icon: 'LP',
    href: '/live-projects',
    key: 'live-projects',
  },
  {
    label: 'Applications',
    icon: 'AP',
    href: '/job-application-management.html',
    key: 'applications',
  },
  {
    label: 'College Directory',
    icon: 'CL',
    href: '/college-directory.html',
    key: 'colleges',
  },
  {
    label: 'Recruitment Activity',
    icon: 'RA',
    href: '/recruitment-activity.html',
    key: 'activity',
  },
]

function HRSidebar({
  activePage,
  className = '',
}: HRSidebarProps) {
  const session = getAuthSession()

  return (
    <aside className={`tpp-sidebar ${className}`}>
      <div className="tpp-brand">
        <h2>TPP</h2>
        <p>Training &amp; Placement Platform</p>
      </div>

      <nav className="tpp-sidebar-nav">
        {menuItems.map((item) => {
          const isActive = item.key === activePage
          const linkClass = `tpp-nav-link ${isActive ? 'active' : ''}`

          return item.href ? (
            <a
              key={item.key}
              href={item.href}
              className={linkClass}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="tpp-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </a>
          ) : (
            <span
              key={item.key}
              className={`${linkClass} tpp-nav-disabled`}
              aria-disabled="true"
              title="This module is not available yet"
            >
              <span className="tpp-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </span>
          )
        })}
      </nav>

      <div className="tpp-sidebar-footer">
        <div className="tpp-sidebar-user">
          <strong>{session?.full_name || 'HR Portal'}</strong>
          <span>{session?.role || 'HR'}</span>
        </div>
        <LogoutButton className="tpp-sidebar-logout" />
      </div>
    </aside>
  )
}

export default HRSidebar
