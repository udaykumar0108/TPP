import { useEffect, useMemo, useState } from 'react'
import { ApiError, getAuthSession, requestJson } from '../api/client'
import LogoutButton from '../components/LogoutButton'
import './TPODashboard.css'

type Job = {
  id: number
  title: string
  company: string
  location: string
  status: string
}

type Application = {
  id: number
  student: string
  rollNumber: string
  job: string
  company: string
  status: string
  appliedAt: string
}

type Interview = {
  id: number
  student: string
  company: string
  round: string
  startsAt: string
  endsAt: string | null
  mode: string
  status: string
}

type Placement = {
  id: number
  student: string
  rollNumber: string
  company: string
  role: string
  placedAt: string
}

type TPODashboardResponse = {
  college_name: string
  total_students: number
  active_jobs: number
  total_applications: number
  shortlisted_applications: number
  placements: number
  connected_companies: number | null
  recent_jobs: {
    id: number
    job_title: string
    company_name: string
    location: string | null
    is_active: boolean
  }[]
  recent_applications: {
    id: number
    student_name: string
    roll_number: string
    job_title: string
    company_name: string
    status: string
    applied_at: string
  }[]
  upcoming_interviews: {
    id: number
    student_name: string
    roll_number: string
    job_title: string
    company_name: string
    round_name: string
    starts_at: string
    ends_at: string | null
    mode: string
    meeting_details: string | null
    interviewer: string | null
    status: string
  }[]
  placement_activity: {
    id: number
    student_name: string
    roll_number: string
    company_name: string
    job_title: string
    placed_at: string
  }[]
}

type DashboardData = {
  collegeName: string
  totalStudents: number
  activeJobs: number
  totalApplications: number
  shortlistedApplications: number
  placements: number
  connectedCompanies: number | null
  recentJobs: Job[]
  recentApplications: Application[]
  upcomingInterviews: Interview[]
  placementActivity: Placement[]
}

function mapDashboard(data: TPODashboardResponse): DashboardData {
  return {
    collegeName: data.college_name,
    totalStudents: data.total_students,
    activeJobs: data.active_jobs,
    totalApplications: data.total_applications,
    shortlistedApplications: data.shortlisted_applications,
    placements: data.placements,
    connectedCompanies: data.connected_companies,
    recentJobs: data.recent_jobs.map((job) => ({
      id: job.id,
      title: job.job_title,
      company: job.company_name,
      location: job.location || 'Location unavailable',
      status: job.is_active ? 'Active' : 'Closed',
    })),
    recentApplications: data.recent_applications.map((application) => ({
      id: application.id,
      student: application.student_name,
      rollNumber: application.roll_number,
      job: application.job_title,
      company: application.company_name,
      status: application.status,
      appliedAt: application.applied_at,
    })),
    upcomingInterviews: data.upcoming_interviews.map((interview) => ({
      id: interview.id,
      student: interview.student_name,
      company: interview.company_name,
      round: interview.round_name,
      startsAt: interview.starts_at,
      endsAt: interview.ends_at,
      mode: interview.mode,
      status: interview.status,
    })),
    placementActivity: data.placement_activity.map((placement) => ({
      id: placement.id,
      student: placement.student_name,
      rollNumber: placement.roll_number,
      company: placement.company_name,
      role: placement.job_title,
      placedAt: placement.placed_at,
    })),
  }
}

function getErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Unable to load the TPO dashboard. Please try again.'
  if (error.status === 401) return 'Your sign-in session is invalid or expired. Please sign in again.'
  if (error.status === 403) return 'Your account does not have permission to access this college dashboard.'
  if (error.status === 404) return 'No college is linked to this TPO account.'
  return error.message
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function TPODashboard() {
  const session = getAuthSession()
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [applicationFilter, setApplicationFilter] = useState('ALL')
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setErrorMessage('')
    requestJson<TPODashboardResponse>('/api/tpo/dashboard/')
      .then((response) => {
        if (active) setDashboard(mapDashboard(response))
      })
      .catch((error: unknown) => {
        if (active) setErrorMessage(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [loadAttempt])

  const filteredApplications = useMemo(() => {
    if (!dashboard || applicationFilter === 'ALL') return dashboard?.recentApplications || []
    return dashboard.recentApplications.filter((application) => application.status === applicationFilter)
  }, [dashboard, applicationFilter])

  const stats = dashboard ? [
    { label: 'Total Students', value: dashboard.totalStudents, icon: 'ST', color: 'blue' },
    { label: 'Active Jobs with Applications', value: dashboard.activeJobs, icon: 'JB', color: 'green' },
    { label: 'Applications', value: dashboard.totalApplications, icon: 'AP', color: 'purple' },
    { label: 'Shortlisted', value: dashboard.shortlistedApplications, icon: 'SL', color: 'orange' },
    { label: 'Placements', value: dashboard.placements, icon: 'PL', color: 'teal' },
    { label: 'Connected Companies', value: dashboard.connectedCompanies ?? '—', icon: 'CO', color: 'pink' },
  ] : []

  return (
    <div className="tpo-dashboard">
      <header className="tpo-dashboard-header">
        <div>
          <h1>TPO Dashboard</h1>
          <p>{dashboard?.collegeName || 'Training and Placement overview'}</p>
        </div>
        <div className="tpo-dashboard-user-actions">
          <span className="tpo-dashboard-role">{session?.full_name || 'TPO Panel'}</span>
          <a className="tpo-dashboard-interviews-link" href="/tpo-interview-list.html">Interviews</a>
          <LogoutButton className="tpo-dashboard-logout" />
        </div>
      </header>

      {isLoading && <p className="tpo-dashboard-section" role="status">Loading college dashboard...</p>}
      {!isLoading && errorMessage && (
        <div className="tpo-dashboard-section tpo-dashboard-unavailable" role="alert">
          <p>{errorMessage}</p>
          <button type="button" className="tpo-dashboard-retry" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Retry</button>
        </div>
      )}

      {!isLoading && dashboard && (
        <>
          <section className="tpo-dashboard-stats">
            {stats.map((stat) => (
              <div className="tpo-dashboard-stat-card" key={stat.label}>
                <div className={`tpo-stat-icon ${stat.color}`}>{stat.icon}</div>
                <div><p>{stat.label}</p><h2>{stat.value}</h2></div>
              </div>
            ))}
          </section>

          <section className="tpo-dashboard-section">
            <div className="tpo-dashboard-section-header"><h2>Recent Job Opportunities</h2><span>{dashboard.recentJobs.length} jobs</span></div>
            <div className="tpo-dashboard-table-wrapper">
              <table className="tpo-dashboard-table">
                <thead><tr><th>Job Title</th><th>Company</th><th>Location</th><th>Status</th></tr></thead>
                <tbody>
                  {dashboard.recentJobs.map((job) => <tr key={job.id}><td>{job.title}</td><td>{job.company}</td><td>{job.location}</td><td><span className={`tpo-dashboard-status ${job.status.toLowerCase()}`}>{job.status}</span></td></tr>)}
                  {dashboard.recentJobs.length === 0 && <tr><td colSpan={4} className="tpo-dashboard-empty">No jobs are available to this college.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <section className="tpo-dashboard-section">
            <div className="tpo-dashboard-section-header">
              <h2>Recent Applications</h2>
              <select value={applicationFilter} onChange={(event) => setApplicationFilter(event.target.value)}>
                <option value="ALL">All Applications</option>
                {Array.from(new Set(dashboard.recentApplications.map((item) => item.status))).map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
              </select>
            </div>
            <div className="tpo-dashboard-table-wrapper">
              <table className="tpo-dashboard-table">
                <thead><tr><th>Student</th><th>Roll Number</th><th>Job</th><th>Company</th><th>Status</th></tr></thead>
                <tbody>
                  {filteredApplications.map((application) => <tr key={application.id}><td>{application.student}</td><td>{application.rollNumber}</td><td>{application.job}</td><td>{application.company}</td><td><span className={`tpo-dashboard-status ${application.status.toLowerCase()}`}>{application.status.replaceAll('_', ' ')}</span></td></tr>)}
                  {filteredApplications.length === 0 && <tr><td colSpan={5} className="tpo-dashboard-empty">No applications are available for this college and filter.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <section className="tpo-dashboard-section">
            <div className="tpo-dashboard-section-header"><h2>Upcoming Interviews</h2><span>{dashboard.upcomingInterviews.length} interviews</span></div>
            <div className="tpo-dashboard-interviews">
              {dashboard.upcomingInterviews.map((interview) => <div className="tpo-dashboard-interview-card" key={interview.id}><div><h3>{interview.student}</h3><p>{interview.company} · {interview.round}</p><small>{formatDateTime(interview.startsAt)} · {interview.mode}</small></div><span className={`tpo-dashboard-status ${interview.status.toLowerCase()}`}>{interview.status}</span></div>)}
              {dashboard.upcomingInterviews.length === 0 && <p className="tpo-dashboard-empty">No upcoming interviews are available.</p>}
            </div>
          </section>

          <section className="tpo-dashboard-section">
            <div className="tpo-dashboard-section-header"><h2>Placement Activity</h2><span>{dashboard.placementActivity.length} records</span></div>
            <div className="tpo-dashboard-table-wrapper">
              <table className="tpo-dashboard-table">
                <thead><tr><th>Student</th><th>Roll Number</th><th>Company</th><th>Job Role</th><th>Placement Date</th></tr></thead>
                <tbody>
                  {dashboard.placementActivity.map((placement) => <tr key={placement.id}><td>{placement.student}</td><td>{placement.rollNumber}</td><td>{placement.company}</td><td>{placement.role}</td><td>{formatDate(placement.placedAt)}</td></tr>)}
                  {dashboard.placementActivity.length === 0 && <tr><td colSpan={5} className="tpo-dashboard-empty">No placement activity is recorded for this college.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <section className="tpo-dashboard-section tpo-dashboard-unavailable" role="status">
            <h2>Other metrics unavailable</h2>
            <p>Student profile completion and pending company-connection data are not included in the available backend contract.</p>
          </section>
        </>
      )}
    </div>
  )
}

export default TPODashboard
