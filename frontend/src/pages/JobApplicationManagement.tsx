
import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { ApiError, requestJson } from '../api/client'
import HRSidebar from './HRSidebar'
import './JobApplicationManagement.css'

type ApplicationStatus =
  | 'APPLIED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'INTERVIEW'
  | 'OFFERED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'WITHDRAWN'
  | 'DECLINED'

type Applicant = {
  id: number
  name: string
  email: string
  phone: string | null
  branch: string | null
  graduationYear: string | null
  college: string
  skills: string[]
  jobTitle: string
  company: string
  location: string | null
  appliedDate: string
  status: string
  interview: string | null
  resumeName: string | null
  resumeAvailable: boolean
}

type ApplicationApiResponse = {
  id: number
  name: string
  email: string
  phone: string | null
  branch: string | null
  graduation_year: string | null
  college: string
  skills: string[]
  job_title: string
  company: string
  location: string | null
  applied_date: string
  status: ApplicationStatus
  interview: string | null
  resume_name: string | null
  resume_available: boolean
}

const initialApplicants: Applicant[] = []

const statusOptions: ApplicationStatus[] = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW',
  'OFFERED',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
  'DECLINED',
]

function fromApiApplication(data: ApplicationApiResponse): Applicant {
  return {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
    branch: data.branch,
    graduationYear: data.graduation_year,
    college: data.college,
    skills: data.skills,
    jobTitle: data.job_title,
    company: data.company,
    location: data.location,
    appliedDate: data.applied_date,
    status: data.status,
    interview: data.interview,
    resumeName: data.resume_name,
    resumeAvailable: data.resume_available,
  }
}

function getApplicationErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Unable to load applications. Please try again.'
  }

  if (error.status === 401) {
    return 'Your sign-in session is invalid or expired. Please sign in again.'
  }

  if (error.status === 403) {
    return 'Your HR account does not have permission to access these applications.'
  }

  if (error.status === 404) {
    return error.message.toLowerCase().includes('no company is linked')
      ? 'This HR account has no company linked. Please contact your platform administrator.'
      : 'The application was not found for your company.'
  }

  return error.message
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function JobApplicationManagement() {
  const [applicants, setApplicants] = useState<Applicant[]>(initialApplicants)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [branchFilter, setBranchFilter] = useState('ALL')
  const [yearFilter, setYearFilter] = useState('ALL')
  const [jobFilter, setJobFilter] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    let isCurrent = true
    setIsLoading(true)
    setLoadError('')

    requestJson<ApplicationApiResponse[]>('/api/hr/applications/?limit=500')
      .then((data) => {
        if (isCurrent) setApplicants(data.map(fromApiApplication))
      })
      .catch((error: unknown) => {
        if (isCurrent) setLoadError(getApplicationErrorMessage(error))
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [loadAttempt])

  const filteredApplicants = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return applicants.filter((applicant) => {
      const matchesSearch =
        applicant.name.toLowerCase().includes(normalizedSearch) ||
        applicant.email.toLowerCase().includes(normalizedSearch) ||
        applicant.jobTitle.toLowerCase().includes(normalizedSearch) ||
        (applicant.phone || '').includes(normalizedSearch)

      const matchesStatus =
        statusFilter === 'ALL' || applicant.status === statusFilter

      const matchesBranch =
        branchFilter === 'ALL' || (applicant.branch || '') === branchFilter

      const matchesYear =
        yearFilter === 'ALL' || (applicant.graduationYear || '') === yearFilter

      const matchesJob =
        jobFilter === 'ALL' || applicant.jobTitle === jobFilter

      const matchesFromDate =
        !dateFrom || applicant.appliedDate >= dateFrom

      const matchesToDate =
        !dateTo || applicant.appliedDate <= dateTo

      return (
        matchesSearch &&
        matchesStatus &&
        matchesBranch &&
        matchesYear &&
        matchesJob &&
        matchesFromDate &&
        matchesToDate
      )
    })
  }, [
    applicants,
    search,
    statusFilter,
    branchFilter,
    yearFilter,
    jobFilter,
    dateFrom,
    dateTo,
  ])

  const counts = {
    total: applicants.length,
    applied: applicants.filter((item) => item.status === 'APPLIED').length,
    review: applicants.filter((item) => item.status === 'UNDER_REVIEW').length,
    shortlisted: applicants.filter((item) => item.status === 'SHORTLISTED').length,
    rejected: applicants.filter((item) => item.status === 'REJECTED').length,
  }

  async function updateStatus(id: number, status: ApplicationStatus) {
    if (updatingId !== null) return

    setUpdatingId(id)
    setNotice('')
    try {
      const updated = fromApiApplication(await requestJson<ApplicationApiResponse>(
        `/api/hr/applications/${id}/status`,
        { method: 'PATCH', body: { status } },
      ))
      setApplicants((current) => current.map((item) => item.id === id ? updated : item))
      setSelectedApplicant((current) => current?.id === id ? updated : current)
      setNotice(`Application status updated to ${status.replaceAll('_', ' ')}.`)
      setLoadAttempt((attempt) => attempt + 1)
    } catch (error) {
      setNotice(getApplicationErrorMessage(error))
    } finally {
      setUpdatingId(null)
    }
  }

  function handleStatusChange(event: ChangeEvent<HTMLSelectElement>, id: number) {
    void updateStatus(id, event.target.value as ApplicationStatus)
  }

  async function openApplicantDetails(applicant: Applicant) {
    setSelectedApplicant(applicant)
    setDetailError('')
    setIsLoadingDetails(true)
    try {
      const detail = await requestJson<ApplicationApiResponse>(`/api/hr/applications/${applicant.id}`)
      setSelectedApplicant(fromApiApplication(detail))
    } catch (error) {
      setDetailError(getApplicationErrorMessage(error))
    } finally {
      setIsLoadingDetails(false)
    }
  }

  function clearFilters() {
    setSearch('')
    setStatusFilter('ALL')
    setBranchFilter('ALL')
    setYearFilter('ALL')
    setJobFilter('ALL')
    setDateFrom('')
    setDateTo('')
  }

  function handleModalKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      setSelectedApplicant(null)
    }
  }

  return (
    <div className="application-page">
      <HRSidebar
        activePage="applications"
        className="application-sidebar"
      />

      <main className="application-main">
        <header className="application-header">
          <div>
            <p className="application-eyebrow">HR PORTAL / RECRUITMENT</p>
            <h1>Job Application Management</h1>
            <p>Review company applications when the canonical application API is available.</p>
          </div>

          <div className="application-user">
            <span className="application-user-avatar">HR</span>
            <span>
              <strong>HR Manager</strong>
              <small>Recruitment Team</small>
            </span>
          </div>
        </header>

        <section className="application-welcome">
          <div>
            <h2>Applicant Overview</h2>
            <p>Review candidate applications received for your company jobs.</p>
          </div>
          <span className="application-welcome-tag">LIVE APPLICATIONS</span>
        </section>

        <section className="application-stats">
          <article className="application-stat-card">
            <span>Total Applications</span>
            <strong>{isLoading || loadError ? '—' : counts.total}</strong>
            <small>All received applications</small>
          </article>

          <article className="application-stat-card">
            <span>Applied</span>
            <strong>{isLoading || loadError ? '—' : counts.applied}</strong>
            <small>New applications</small>
          </article>

          <article className="application-stat-card">
            <span>Under Review</span>
            <strong>{isLoading || loadError ? '—' : counts.review}</strong>
            <small>Currently being reviewed</small>
          </article>

          <article className="application-stat-card">
            <span>Shortlisted</span>
            <strong>{isLoading || loadError ? '—' : counts.shortlisted}</strong>
            <small>Moved to next stage</small>
          </article>

          <article className="application-stat-card">
            <span>Rejected</span>
            <strong>{isLoading || loadError ? '—' : counts.rejected}</strong>
            <small>Rejected applications</small>
          </article>
        </section>

        <section className="application-panel">
          <div className="application-panel-heading">
            <div>
              <h2>Applicants</h2>
              <p>Search and filter applications to review candidate details.</p>
            </div>

            <span className="application-result-count">
              {isLoading || loadError ? '—' : `${filteredApplicants.length} result(s)`}
            </span>
          </div>

          <div className="application-filters">
            <label className="application-search">
              <span>Search applicants</span>
              <input
                type="search"
                placeholder="Search name, email, phone or job title"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <label>
              <span>Application Status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="ALL">All statuses</option>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Job Title</span>
              <select
                value={jobFilter}
                onChange={(event) => setJobFilter(event.target.value)}
              >
                <option value="ALL">All jobs</option>
                {Array.from(new Set(applicants.map((item) => item.jobTitle))).map((job) => (
                  <option key={job} value={job}>{job}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Branch</span>
              <select
                value={branchFilter}
                onChange={(event) => setBranchFilter(event.target.value)}
              >
                <option value="ALL">All branches</option>
                {Array.from(new Set(applicants.map((item) => item.branch).filter((value): value is string => value !== null))).map((branch) => (
                  <option key={branch} value={branch}>{branch}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Graduation Year</span>
              <select
                value={yearFilter}
                onChange={(event) => setYearFilter(event.target.value)}
              >
                <option value="ALL">All years</option>
                {Array.from(new Set(applicants.map((item) => item.graduationYear).filter((value): value is string => value !== null))).map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Applied From</span>
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) => setDateFrom(event.target.value)}
              />
            </label>

            <label>
              <span>Applied To</span>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => setDateTo(event.target.value)}
              />
            </label>

            <button
              type="button"
              className="application-clear-button"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>

          {isLoading && <p className="application-notice" role="status">Loading applications...</p>}
          {!isLoading && loadError && (
            <div className="application-notice" role="alert">
              <span>{loadError}</span>
              <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Retry</button>
            </div>
          )}
          {notice && <p className="application-notice" role="status">{notice}</p>}

          <div className="application-table-wrap">
            <table className="application-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Job Details</th>
                  <th>Branch / Year</th>
                  <th>Applied Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {!isLoading && !loadError && filteredApplicants.map((applicant) => (
                  <tr key={applicant.id}>
                    <td>
                      <div className="applicant-name">{applicant.name}</div>
                      <div className="applicant-email">{applicant.email}</div>
                    </td>

                    <td>
                      <strong>{applicant.jobTitle}</strong>
                      <small>{applicant.company} · {applicant.location || 'Location unavailable'}</small>
                    </td>

                    <td>
                      <strong>{applicant.branch || 'Branch unavailable'}</strong>
                      <small>Graduation: {applicant.graduationYear || 'Unavailable'}</small>
                    </td>

                    <td>{formatDate(applicant.appliedDate)}</td>

                    <td>
                      <span className={`application-status status-${applicant.status.toLowerCase()}`}>
                        {applicant.status.replaceAll('_', ' ')}
                      </span>
                    </td>

                    <td>
                      <div className="application-row-actions">
                        <button
                          type="button"
                          className="application-view-button"
                          onClick={() => void openApplicantDetails(applicant)}
                        >
                          View
                        </button>
                        <select
                          aria-label={`Update status for ${applicant.name}`}
                          value={applicant.status}
                          disabled={updatingId !== null}
                          onChange={(event) => handleStatusChange(event, applicant.id)}
                        >
                          {statusOptions.map((status) => (
                            <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!isLoading && !loadError && filteredApplicants.length === 0 && (
              <div className="application-empty">
                <h3>No applications found</h3>
                <p>
                  Try changing your search or filters.
                </p>
                <button type="button" onClick={clearFilters}>Clear filters</button>
              </div>
            )}
          </div>
        </section>

        <p className="application-demo-note">
          Integration is pending confirmation of the canonical models, company-scoped endpoints, allowed status transitions and authorized resume access.
        </p>
      </main>

      {selectedApplicant && (
        <div
          className="application-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedApplicant(null)
            }
          }}
        >
          <section
            className="application-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="applicant-modal-title"
            tabIndex={-1}
            onKeyDown={handleModalKeyDown}
          >
            <div className="application-modal-heading">
              <div>
                <p>APPLICATION DETAILS</p>
                <h2 id="applicant-modal-title">{selectedApplicant.name}</h2>
              </div>

              <button
                type="button"
                className="application-modal-close"
                onClick={() => setSelectedApplicant(null)}
                aria-label="Close applicant details"
              >
                ×
              </button>
            </div>

            {isLoadingDetails ? (
              <p className="application-notice" role="status">Loading application details...</p>
            ) : detailError ? (
              <p className="application-notice" role="alert">{detailError}</p>
            ) : (
            <>
            <div className="application-detail-grid">
              <div><span>Email</span><strong>{selectedApplicant.email}</strong></div>
              <div><span>Phone</span><strong>{selectedApplicant.phone || 'Not provided'}</strong></div>
              <div><span>College</span><strong>{selectedApplicant.college}</strong></div>
              <div><span>Branch</span><strong>{selectedApplicant.branch || 'Not provided'}</strong></div>
              <div><span>Graduation Year</span><strong>{selectedApplicant.graduationYear || 'Not provided'}</strong></div>
              <div><span>Applied Date</span><strong>{formatDate(selectedApplicant.appliedDate)}</strong></div>
              <div><span>Job Title</span><strong>{selectedApplicant.jobTitle}</strong></div>
              <div><span>Company</span><strong>{selectedApplicant.company}</strong></div>
              <div><span>Location</span><strong>{selectedApplicant.location || 'Not provided'}</strong></div>
            </div>

            <div className="application-detail-section">
              <h3>Skills</h3>
              <div className="application-skill-list">
                {selectedApplicant.skills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            </div>

            <div className="application-detail-section">
              <h3>Resume</h3>
              <div className="application-resume-placeholder">
                <div>
                  <strong>{selectedApplicant.resumeName || 'Resume unavailable'}</strong>
                  <small>
                    {selectedApplicant.resumeAvailable
                      ? 'No authorized resume download endpoint is configured.'
                      : 'Resume storage and authorized downloads are not available in the backend.'}
                  </small>
                </div>
                <span>—</span>
              </div>
            </div>

            <div className="application-detail-section">
              <h3>Interview</h3>
              <p className="application-interview-info">
                {selectedApplicant.interview || 'No interview information is available.'}
              </p>
            </div>

            <div className="application-modal-status">
              <label>
                Application Status
                <select
                  value={selectedApplicant.status}
                  disabled={updatingId !== null}
                  onChange={(event) => handleStatusChange(event, selectedApplicant.id)}
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="application-modal-actions">
              <button type="button" className="application-shortlist-button" disabled={updatingId !== null} onClick={() => void updateStatus(selectedApplicant.id, 'SHORTLISTED')}>
                Shortlist
              </button>
              <button type="button" className="application-reject-button" disabled={updatingId !== null} onClick={() => void updateStatus(selectedApplicant.id, 'REJECTED')}>
                Reject
              </button>
              <button type="button" className="application-done-button" onClick={() => setSelectedApplicant(null)}>
                Close
              </button>
            </div>
            </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default JobApplicationManagement
