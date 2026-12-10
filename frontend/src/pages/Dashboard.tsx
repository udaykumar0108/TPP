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
type Job = { id: number; title: string; company: string; location: string | null; deadline: string | null }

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
      apiFetch<Job[]>('/api/jobs/active'),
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

  const cards = stats ? role === 'TPO'
    ? [
      { title: 'College Students', value: stats.totalStudents },
      { title: 'Upcoming Events', value: stats.upcomingEvents },
      { title: 'Active Opportunities', value: stats.careerOpportunities },
      { title: 'Applications', value: stats.totalApplications },
      { title: 'Shortlisted / Interview', value: stats.shortlistedApplications },
      { title: 'Accepted Placements', value: stats.recordedPlacements },
    ]
    : role === 'Student'
      ? [
        { title: 'Eligible Opportunities', value: stats.careerOpportunities },
        { title: 'My Applications', value: stats.totalApplications },
        { title: 'Shortlisted / Interview', value: stats.shortlistedApplications },
      ]
      : [
        { title: 'Global Active Jobs', value: stats.careerOpportunities },
        { title: 'Applications to Global Jobs', value: stats.totalApplications },
        { title: 'Shortlisted / Interview', value: stats.shortlistedApplications },
      ]
    : []

  return (
    <div>
      <h2 className="mb-2 text-xl font-semibold text-slate-800">
        {role === 'TPO' ? 'College Placement Dashboard' : role === 'HR' ? 'HR Dashboard' : 'Student Dashboard'}
      </h2>
      <p className="mb-6 text-slate-500">
        {role === 'TPO' ? 'College roster, job applications, placement progress, and active opportunities.'
          : role === 'Student' ? 'Your eligible career opportunities and application progress.'
            : 'Global job openings and their application progress.'}
      </p>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {loading && <p className="text-slate-500">Loading dashboard...</p>}
      {error && <button type="button" onClick={() => void loadDashboard()} className="mb-4 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">Retry</button>}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((stat) => (
          <div key={stat.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{stat.title}</p>
            <h3 className="mt-1 text-2xl font-bold text-slate-800">{stat.value}</h3>
          </div>
        ))}
      </div>

      {role === 'TPO' && stats && !loading && (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap gap-3">
            <Link to="/tpo/students" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">Manage students</Link>
            <Link to="/tpo/college-jobs" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">College jobs & placements</Link>
            <Link to="/careers" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Manage career opportunities</Link>
          </div>
        </section>
      )}

      {stats && !loading && (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-800">Available active opportunities</h3>
            <Link to={role === 'Student' ? '/student/jobs' : '/careers'} className="text-sm font-medium text-blue-600 hover:underline">
              {role === 'Student' ? 'Browse opportunities' : 'Manage career opportunities'}
            </Link>
          </div>
          {opportunities.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {opportunities.slice(0, 3).map((job) => (
                <li key={job.id} className="py-3">
                  <p className="font-medium text-slate-800">{job.title}</p>
                  <p className="text-sm text-slate-500">{job.company} · {job.location ?? 'Location not provided'} · Deadline: {job.deadline ?? 'Not provided'}</p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-slate-500">No active opportunities are available to your account.</p>}
        </section>
      )}
      {!loading && role === 'TPO' && (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          A recent activity feed is not available in the backend yet. Application and accepted-placement statistics above are live database counts.
        </p>
      )}
    </div>
  )
}

export default Dashboard
