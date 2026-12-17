
import { useEffect, useState } from 'react'
import { ApiError, getAuthSession, requestJson } from '../api/client'
import HRSidebar from './HRSidebar'
import './HRDashboard.css'

type HRDashboardData = {
  company_name: string
  verification_status: string
  total_recruiters: number
  active_recruiters: number
  inactive_recruiters: number
  total_jobs: number
  active_jobs: number
  total_applications: number
  shortlisted_applications: number
  upcoming_interviews: number
  recent_recruiters: {
    id: number
    full_name: string
    designation: string
    is_active: boolean
    created_at: string | null
  }[]
  recent_applications: {
    id: number
    student_name: string
    job_title: string
    status: string
    applied_at: string
  }[]
}

function getDashboardErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Unable to load dashboard data. Please try again.'
  }

  if (error.status === 401) {
    return 'Your sign-in session is invalid or expired. Please sign in again.'
  }

  if (error.status === 403) {
    return 'Your account does not have permission to access the HR dashboard.'
  }

  if (error.status === 404) {
    if (error.message.toLowerCase().includes('no company is linked')) {
      return 'This HR account has no company linked. Please contact your platform administrator.'
    }
    return 'The company profile for this HR account was not found.'
  }

  return error.message
}

function formatStatus(status: string): string {
  if (status.toUpperCase() === 'PENDING') return 'Pending Verification'

  return status
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function formatDate(date: string | null): string {
  if (!date) return 'Date unavailable'

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function HRDashboard() {
  const session = getAuthSession()
  const [dashboard, setDashboard] = useState<HRDashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    let isCurrent = true

    setIsLoading(true)
    setErrorMessage('')

    requestJson<HRDashboardData>('/api/hr/dashboard/')
      .then((data) => {
        if (isCurrent) setDashboard(data)
      })
      .catch((error: unknown) => {
        if (isCurrent) setErrorMessage(getDashboardErrorMessage(error))
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [loadAttempt])

  const dashboardStats = dashboard ? [
    {
      label: 'Company Status',
      value: formatStatus(dashboard.verification_status),
      description: dashboard.company_name,
    },
    {
      label: 'Total Recruiters',
      value: dashboard.total_recruiters,
      description: 'Company recruiters',
    },
    {
      label: 'Active Recruiters',
      value: dashboard.active_recruiters,
      description: 'Currently active',
    },
    {
      label: 'Inactive Recruiters',
      value: dashboard.inactive_recruiters,
      description: 'Currently inactive',
    },
    {
      label: 'Total Jobs',
      value: dashboard.total_jobs,
      description: 'Company job postings',
    },
    {
      label: 'Active Jobs',
      value: dashboard.active_jobs,
      description: 'Currently open',
    },
    {
      label: 'Applications',
      value: dashboard.total_applications,
      description: 'Across company jobs',
    },
    {
      label: 'Shortlisted',
      value: dashboard.shortlisted_applications,
      description: 'Applications shortlisted',
    },
    {
      label: 'Upcoming Interviews',
      value: dashboard.upcoming_interviews,
      description: 'Scheduled or rescheduled',
    },
  ] : []

  return (
    <div className="hr-dashboard-page">
      <HRSidebar
        activePage="dashboard"
        className="hr-dashboard-sidebar"
      />

      <main className="hr-dashboard-main">
        <header className="hr-dashboard-header">
          <div>
            <h1>HR Dashboard</h1>
            <p>
              Welcome to your Training &amp; Placement Platform
            </p>
          </div>

          <div className="hr-dashboard-user">
            <div className="hr-user-avatar">HR</div>
            <div>
              <strong>{session?.full_name || 'HR User'}</strong>
              <span>{session?.role || 'HR'}</span>
            </div>
          </div>
        </header>

        <section className="hr-welcome-card">
          <div>
            <h2>Welcome Back!</h2>
            <p>
              Manage your company profile and recruiter team from one place.
            </p>
          </div>

          <span className="hr-welcome-icon">TPP</span>
        </section>

        {isLoading && (
          <p className="hr-dashboard-feedback" role="status">
            Loading company dashboard...
          </p>
        )}

        {!isLoading && errorMessage && (
          <div className="hr-dashboard-feedback error" role="alert">
            <p>{errorMessage}</p>
            <button
              type="button"
              className="hr-dashboard-retry"
              onClick={() => setLoadAttempt((attempt) => attempt + 1)}
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && dashboard && (
          <>
            <section className="hr-dashboard-stats">
              {dashboardStats.map((stat) => (
                <div className="hr-stat-card" key={stat.label}>
                  <span>{stat.label}</span>
                  <h2>{stat.value}</h2>
                  <p>{stat.description}</p>
                </div>
              ))}
            </section>

            <section className="hr-dashboard-content">
          <div className="hr-dashboard-card">
            <div className="hr-section-heading">
              <h2>Quick Actions</h2>
              <p>Access your frequently used modules</p>
            </div>

            <div className="hr-quick-actions">
              <a
                href="/company-profile.html"
                className="hr-action-item"
              >
                <span className="hr-action-icon">CP</span>
                <div>
                  <strong>Company Profile</strong>
                  <p>View and update company information</p>
                </div>
                <span>→</span>
              </a>

              <a
                href="/recruiter-management.html"
                className="hr-action-item"
              >
                <span className="hr-action-icon">RC</span>
                <div>
                  <strong>Recruiter Management</strong>
                  <p>Add, edit and manage recruiters</p>
                </div>
                <span>→</span>
              </a>

              <a
                href="/job-application-management.html"
                className="hr-action-item"
              >
                <span className="hr-action-icon">AP</span>
                <div>
                  <strong>Job Applications</strong>
                  <p>View and manage candidate applications</p>
                </div>
                <span>→</span>
              </a>
            </div>
          </div>

          <div className="hr-dashboard-card">
            <div className="hr-section-heading">
              <h2>Recent Recruiters</h2>
              <p>Most recently added to {dashboard.company_name}</p>
            </div>

            <div className="hr-activity-list">
              {dashboard.recent_recruiters.map((recruiter) => (
                <div className="hr-activity-item" key={recruiter.id}>
                  <span className={`hr-activity-dot ${recruiter.is_active ? 'active' : 'inactive'}`} />
                  <div>
                    <strong>{recruiter.full_name}</strong>
                    <p>{recruiter.designation}</p>
                    <p>
                      {recruiter.is_active ? 'Active' : 'Inactive'} · Added {formatDate(recruiter.created_at)}
                    </p>
                  </div>
                </div>
              ))}
              {dashboard.recent_recruiters.length === 0 && (
                <p className="hr-dashboard-empty">
                  No recruiters have been added to this company yet.
                </p>
              )}
            </div>
          </div>

          <div className="hr-dashboard-card">
            <div className="hr-section-heading">
              <h2>Recent Applications</h2>
              <p>Latest applications for {dashboard.company_name} jobs</p>
            </div>

            <div className="hr-activity-list">
              {dashboard.recent_applications.map((application) => (
                <div className="hr-activity-item" key={application.id}>
                  <span className="hr-activity-dot" />
                  <div>
                    <strong>{application.student_name}</strong>
                    <p>{application.job_title}</p>
                    <p>
                      {formatStatus(application.status)} · Applied {formatDate(application.applied_at)}
                    </p>
                  </div>
                </div>
              ))}
              {dashboard.recent_applications.length === 0 && (
                <p className="hr-dashboard-empty">
                  No applications have been received yet.
                </p>
              )}
            </div>
          </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

export default HRDashboard
