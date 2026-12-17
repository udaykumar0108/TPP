import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { apiFetch } from '../services/api'

type DashboardStats = {
  totalStudents: number
  upcomingEvents: number
  careerOpportunities: number
  totalApplications: number
  shortlistedApplications: number
  recordedPlacements: number
}
type Job = { id: number; title: string; company_name: string | null; location: string | null; application_deadline: string }
type DashboardCard = { title: string; value: number; icon: string; detail: string; tone: string }
type DashboardAction = { title: string; detail: string; icon: string; to: string }

function Dashboard() {
  const { user } = useAuth()
  const role = user?.role
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [opportunities, setOpportunities] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboardData = useCallback(async () => {
    const [dashboardStats, availableJobs] = await Promise.all([
      apiFetch<DashboardStats>('/api/dashboard/stats'),
      apiFetch<Job[]>('/api/jobs?limit=3'),
    ])
    return { dashboardStats, availableJobs }
  }, [])

  async function loadDashboard() {
    setLoading(true)
    setError('')
    try {
      const { dashboardStats, availableJobs } = await fetchDashboardData()
      setStats(dashboardStats)
      setOpportunities(availableJobs)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'there'
  const description = role === 'TPO'
    ? 'Keep your college community, opportunities, and placement activity moving forward.'
    : role === 'Student'
      ? 'Discover opportunities that match your profile and keep track of your progress.'
      : 'Manage global opportunities and follow candidate progress from one place.'
  const primaryAction = role === 'Student'
    ? { label: 'Explore opportunities', to: '/student/jobs', icon: '↗' }
    : { label: 'Manage opportunities', to: '/careers', icon: '↗' }

  useEffect(() => {
    let active = true
    fetchDashboardData()
      .then(({ dashboardStats, availableJobs }) => {
        if (active) {
          setStats(dashboardStats)
          setOpportunities(availableJobs)
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load dashboard')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchDashboardData])

  const cards: DashboardCard[] = stats ? role === 'TPO'
    ? [
      { title: 'College Students', value: stats.totalStudents, icon: '🎓', detail: 'In your college roster', tone: 'bg-blue-50 text-blue-700' },
      { title: 'Upcoming Events', value: stats.upcomingEvents, icon: '📅', detail: 'Events on the calendar', tone: 'bg-violet-50 text-violet-700' },
      { title: 'Active Opportunities', value: stats.careerOpportunities, icon: '💼', detail: 'Open for applications', tone: 'bg-emerald-50 text-emerald-700' },
      { title: 'Applications', value: stats.totalApplications, icon: '📄', detail: 'Across college opportunities', tone: 'bg-amber-50 text-amber-700' },
      { title: 'Shortlisted / Interview', value: stats.shortlistedApplications, icon: '⭐', detail: 'Moving through review', tone: 'bg-orange-50 text-orange-700' },
      { title: 'Accepted Placements', value: stats.recordedPlacements, icon: '🎉', detail: 'Offers accepted', tone: 'bg-teal-50 text-teal-700' },
    ]
    : role === 'Student'
      ? [
        { title: 'Open Opportunities', value: stats.careerOpportunities, icon: '💼', detail: 'Currently open for applications', tone: 'bg-blue-50 text-blue-700' },
        { title: 'My Applications', value: stats.totalApplications, icon: '📄', detail: 'Applications submitted', tone: 'bg-violet-50 text-violet-700' },
        { title: 'Shortlisted / Interview', value: stats.shortlistedApplications, icon: '⭐', detail: 'Positive next steps', tone: 'bg-emerald-50 text-emerald-700' },
      ]
      : [
        { title: 'Global Active Jobs', value: stats.careerOpportunities, icon: '💼', detail: 'Open company opportunities', tone: 'bg-blue-50 text-blue-700' },
        { title: 'Applications to Global Jobs', value: stats.totalApplications, icon: '📄', detail: 'Candidate applications', tone: 'bg-violet-50 text-violet-700' },
        { title: 'Shortlisted / Interview', value: stats.shortlistedApplications, icon: '⭐', detail: 'Candidates in review', tone: 'bg-emerald-50 text-emerald-700' },
      ]
    : []

  const actions: DashboardAction[] = role === 'Student'
    ? [
      { title: 'Browse jobs', detail: 'Find roles that fit your profile', icon: '💼', to: '/student/jobs' },
      { title: 'College events', detail: 'See upcoming workshops and events', icon: '📅', to: '/student/events' },
      { title: 'Update profile', detail: 'Keep your academic details current', icon: '👤', to: '/student/profile' },
    ]
    : role === 'TPO'
      ? [
        { title: 'Manage students', detail: 'Review your college roster', icon: '🎓', to: '/tpo/students' },
        { title: 'College placements', detail: 'Monitor applications and outcomes', icon: '📊', to: '/tpo/college-jobs' },
        { title: 'Manage events', detail: 'Create college activities', icon: '📅', to: '/events' },
      ]
      : [
        { title: 'Manage opportunities', detail: 'Create and review global jobs', icon: '💼', to: '/careers' },
      ]

  return (
    <div className="space-y-7">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-800 p-6 text-white shadow-lg shadow-blue-950/10 sm:p-8">
        <div aria-hidden="true" className="absolute -right-12 -top-24 -z-10 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-100">
              {role === 'TPO' ? 'College workspace' : role === 'HR' ? 'Company workspace' : 'Student workspace'}
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome back, {firstName}</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">{description}</p>
          </div>
          <Link
            to={primaryAction.to}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-900"
          >
            {primaryAction.label}
            <span aria-hidden="true">{primaryAction.icon}</span>
          </Link>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-rose-300 bg-white px-4 py-2 font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            Retry
          </button>
        </div>
      )}

      {loading && !stats && (
        <div role="status" aria-label="Loading dashboard statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="h-4 w-28 rounded bg-slate-200" />
              <div className="mt-5 h-8 w-16 rounded bg-slate-200" />
              <span className="sr-only">Loading dashboard...</span>
            </div>
          ))}
        </div>
      )}

      {stats && (
        <section aria-label="Dashboard statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((stat) => (
            <article key={stat.title} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-600">{stat.title}</p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{stat.value}</p>
                </div>
                <span aria-hidden="true" className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg ${stat.tone}`}>
                  {stat.icon}
                </span>
              </div>
              <p className="mt-4 text-xs text-slate-500">{stat.detail}</p>
            </article>
          ))}
        </section>
      )}

      {stats && (
        <section aria-labelledby="quick-actions-heading">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Get things done</p>
              <h3 id="quick-actions-heading" className="mt-1 text-lg font-bold text-slate-900">Quick actions</h3>
            </div>
          </div>
          <div className={`grid gap-3 ${actions.length > 1 ? 'sm:grid-cols-2 xl:grid-cols-3' : 'max-w-xl'}`}>
            {actions.map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg text-blue-800 transition group-hover:bg-blue-100">
                  {action.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-900">{action.title}</span>
                  <span className="mt-1 block text-sm text-slate-500">{action.detail}</span>
                </span>
                <span aria-hidden="true" className="text-lg text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-700">→</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {stats && !loading && (
        <section aria-labelledby="opportunities-heading" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Stay on top of what's next</p>
              <h3 id="opportunities-heading" className="mt-1 text-lg font-bold text-slate-900">Available active opportunities</h3>
            </div>
            <Link
              to={role === 'Student' ? '/student/jobs' : '/careers'}
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-800 transition hover:border-blue-300 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {role === 'Student' ? 'Browse opportunities' : 'Manage opportunities'}
            </Link>
          </div>
          {opportunities.length > 0 ? (
            <ul className="mt-5 divide-y divide-slate-100">
              {opportunities.slice(0, 3).map((job) => (
                <li key={job.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{job.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{job.company_name ?? 'Company not provided'} · {job.location ?? 'Location not provided'}</p>
                  </div>
                  <p className="text-xs font-medium text-slate-500">Deadline: {job.application_deadline}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-5 flex flex-col items-center rounded-xl bg-slate-50 px-5 py-8 text-center">
              <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-xl">🧭</span>
              <h4 className="mt-3 font-semibold text-slate-900">Nothing new just yet</h4>
              <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
                {role === 'Student'
                  ? 'New opportunities that match your profile will appear here. Check back soon or browse all available jobs.'
                  : 'Published opportunities will appear here for you and your community.'}
              </p>
            </div>
          )}
        </section>
      )}

      {!loading && role === 'TPO' && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          A recent activity feed is not available in the backend yet. Application and accepted-placement statistics above are live database counts.
        </p>
      )}
    </div>
  )
}

export default Dashboard
