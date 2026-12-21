import {
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ClipboardCheck,
  ContactRound,
  FileUser,
  GraduationCap,
  Handshake,
  Landmark,
  LayoutDashboard,
  ListChecks,
  MessagesSquare,
  Network,
  NotebookPen,
  Presentation,
  Rocket,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { AuthUser } from '../../auth/types'

export type Role = AuthUser['role']
export type Destination = { name: string; path: string; icon: LucideIcon }
type Workspace = {
  label: string
  intro: string
  action: string
  links: Destination[]
}
const link = (name: string, path: string, icon: LucideIcon): Destination => ({
  name,
  path,
  icon,
})
const home = link('Dashboard', '/dashboard', LayoutDashboard)
const projects = link('Live Industry Projects', '/live-projects', Rocket)
const resources = link('Learning & Guidance', '/new-modules', BookOpen)
const notifications = link('Notifications', '/notifications', Bell)

export const workspaces: Record<Role, Workspace> = {
  Student: {
    label: 'Student',
    intro:
      'Find your next opportunity, prepare for interviews and follow your applications.',
    action: 'Explore jobs',
    links: [
      home,
      link('Student Job Opportunities', '/student/jobs', BriefcaseBusiness),
      link('College Events', '/student/events', CalendarDays),
      link('My Interviews', '/student/interviews', MessagesSquare),
      link('Student Profile', '/student/profile', UserRound),
      link('Internships', '/student/internships', NotebookPen),
      link(
        'Internship Applications',
        '/student/internships/applications',
        ClipboardCheck,
      ),
      projects,
      resources,
      notifications,
    ],
  },
  TPO: {
    label: 'Placement office',
    intro:
      'Keep track of your students, employer connections and upcoming placement drives.',
    action: 'Manage opportunities',
    links: [
      home,
      link('Career Opportunities', '/careers', BriefcaseBusiness),
      link('Student Management', '/tpo/students', GraduationCap),
      link('College Jobs & Placements', '/tpo/college-jobs', ListChecks),
      link('Events & Workshops', '/events', CalendarDays),
      link('College Management', '/tpo/college', Landmark),
      link('HR Connections', '/tpo/hr-connections', Handshake),
      link('Interview Management', '/tpo-interview-list.html', MessagesSquare),
      link('Placement Team', '/tpo/placement-team', Users),
      projects,
      resources,
      link('Placement Overview', '/tpo-dashboard.html', Presentation),
      notifications,
    ],
  },
  HR: {
    label: 'Recruitment',
    intro:
      'Manage hiring across campuses, review candidates and work with your recruiting team.',
    action: 'Manage jobs',
    links: [
      link('Dashboard', '/hr-dashboard.html', LayoutDashboard),
      link('Job Management', '/careers', BriefcaseBusiness),
      link('Company Profile', '/company-profile.html', Building2),
      link('Recruiters', '/recruiter-management.html', Users),
      link('Applications', '/job-application-management.html', FileUser),
      link('College Directory', '/college-directory.html', Landmark),
      link('Recruitment Activity', '/recruitment-activity.html', ListChecks),
      link('Internships', '/internships/hr', NotebookPen),
      projects,
      notifications,
    ],
  },
  PlatformAdmin: {
    label: 'Platform administration',
    intro:
      'Manage accounts and review colleges, companies and training providers.',
    action: 'Manage users',
    links: [
      link('Platform Admin', '/admin', LayoutDashboard),
      link('User Management', '/admin/users', Users),
      link('College Reviews', '/admin/colleges', Landmark),
      link('Company Reviews', '/admin/companies', Building2),
      link('Review Providers', '/admin/providers', ShieldCheck),
      link('Platform Settings', '/admin/settings', Settings),
      projects,
      notifications,
    ],
  },
  Provider: {
    label: 'Training provider',
    intro:
      'Manage your organization, publish opportunities and follow participation.',
    action: 'View opportunities',
    links: [
      link('Provider Dashboard', '/provider/dashboard', LayoutDashboard),
      link('Opportunities', '/provider/opportunities', Presentation),
      link('Provider Profile', '/provider/profile', ContactRound),
      link('Verification Status', '/provider/verification', ShieldCheck),
      notifications,
    ],
  },
}

export function currentDestination(links: Destination[], path: string) {
  const target =
    path.startsWith('/jobs/') || path === '/jobs'
      ? '/careers'
      : path.startsWith('/internships/')
        ? '/internships/hr'
        : path
  return (
    links
      .filter(
        (item) => target === item.path || target.startsWith(item.path + '/'),
      )
      .sort((a, b) => b.path.length - a.path.length)[0] ?? {
      name: 'Workspace',
      path,
      icon: Network,
    }
  )
}
