
import { useEffect, useMemo, useState } from 'react'
import { ApiError, getAuthSession, requestJson } from '../api/client'
import LogoutButton from '../components/LogoutButton'
import './TPOInterviewList.css'

type Interview = {
  id: number
  studentName: string
  rollNumber: string
  jobTitle: string
  company: string
  round: string
  startsAt: string
  endsAt: string | null
  mode: string
  meetingDetails: string | null
  interviewer: string | null
  status: string
}

type InterviewApiResponse = {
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
}

function fromApiInterview(data: InterviewApiResponse): Interview {
  return {
    id: data.id,
    studentName: data.student_name,
    rollNumber: data.roll_number,
    jobTitle: data.job_title,
    company: data.company_name,
    round: data.round_name,
    startsAt: data.starts_at,
    endsAt: data.ends_at,
    mode: data.mode,
    meetingDetails: data.meeting_details,
    interviewer: data.interviewer,
    status: data.status,
  }
}

function getInterviewErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Unable to load interviews. Please try again.'
  if (error.status === 401) return 'Your sign-in session is invalid or expired. Please sign in again.'
  if (error.status === 403) return 'Your TPO account does not have permission to view these interviews.'
  if (error.status === 404) return 'No college is linked to this TPO account, or the requested interview was not found.'
  return error.message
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

function TPOInterviewList() {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedInterviewId, setSelectedInterviewId] = useState<number | null>(null)
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [detailError, setDetailError] = useState('')
  const session = getAuthSession()

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setLoadError('')
    requestJson<InterviewApiResponse[]>('/api/tpo/interviews/')
      .then((data) => {
        if (active) setInterviews(data.map(fromApiInterview))
      })
      .catch((error: unknown) => {
        if (active) setLoadError(getInterviewErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (selectedInterviewId === null) return
    let active = true
    setIsLoadingDetails(true)
    setDetailError('')
    requestJson<InterviewApiResponse>(`/api/tpo/interviews/${selectedInterviewId}`)
      .then((data) => {
        if (active) setSelectedInterview(fromApiInterview(data))
      })
      .catch((error: unknown) => {
        if (active) setDetailError(getInterviewErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoadingDetails(false)
      })
    return () => { active = false }
  }, [selectedInterviewId])

  const filteredInterviews = useMemo(() => {
    const searchText = search.trim().toLowerCase()
    return interviews.filter((interview) => {
      const matchesSearch =
        interview.studentName.toLowerCase().includes(searchText) ||
        interview.rollNumber.toLowerCase().includes(searchText) ||
        interview.company.toLowerCase().includes(searchText) ||
        interview.jobTitle.toLowerCase().includes(searchText)
      return matchesSearch && (statusFilter === 'ALL' || interview.status === statusFilter)
    })
  }, [interviews, search, statusFilter])

  const statuses = Array.from(new Set(interviews.map((interview) => interview.status)))
  const closeDetails = () => {
    setSelectedInterviewId(null)
    setSelectedInterview(null)
  }

  return (
    <div className="tpo-interviews-page">
      <div className="tpo-interviews-header">
        <div>
          <h1>Interview Management</h1>
          <p>View interview schedules and updates for your students.</p>
        </div>
        <div className="tpo-interviews-user-actions">
          <span>{session?.full_name || 'TPO Panel'}</span>
          <a className="tpo-interview-dashboard-link" href="/tpo-dashboard.html">Dashboard</a>
          <LogoutButton className="tpo-interview-logout" />
        </div>
      </div>

      <div className="tpo-interview-stats">
        <div className="tpo-interview-stat"><span>Total Interviews</span><h2>{isLoading || loadError ? '—' : interviews.length}</h2></div>
        <div className="tpo-interview-stat"><span>Scheduled</span><h2>{isLoading || loadError ? '—' : interviews.filter((item) => item.status === 'SCHEDULED').length}</h2></div>
        <div className="tpo-interview-stat"><span>Rescheduled</span><h2>{isLoading || loadError ? '—' : interviews.filter((item) => item.status === 'RESCHEDULED').length}</h2></div>
        <div className="tpo-interview-stat"><span>Completed</span><h2>{isLoading || loadError ? '—' : interviews.filter((item) => item.status === 'COMPLETED').length}</h2></div>
      </div>

      <div className="tpo-interview-content">
        <div className="tpo-interview-toolbar">
          <input
            type="search"
            placeholder="Search student, roll number, company or job..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ALL">All Statuses</option>
            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </div>

        {isLoading && <p className="tpo-interview-unavailable" role="status">Loading interviews...</p>}
        {!isLoading && loadError && <p className="tpo-interview-unavailable" role="alert">{loadError}</p>}

        <div className="tpo-interview-table-wrapper">
          <table className="tpo-interview-table">
            <thead><tr><th>Student</th><th>Company & Job</th><th>Interview Round</th><th>Date & Time</th><th>Mode</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {!isLoading && !loadError && filteredInterviews.map((interview) => (
                <tr key={interview.id}>
                  <td><strong>{interview.studentName}</strong><small>{interview.rollNumber}</small></td>
                  <td><strong>{interview.company}</strong><small>{interview.jobTitle}</small></td>
                  <td>{interview.round}</td>
                  <td>{formatDateTime(interview.startsAt)}<small>{interview.endsAt ? `Until ${formatDateTime(interview.endsAt)}` : ''}</small></td>
                  <td>{interview.mode}</td>
                  <td><span className={`tpo-interview-status ${interview.status.toLowerCase()}`}>{interview.status}</span></td>
                  <td><button type="button" className="tpo-interview-view-btn" onClick={() => { setSelectedInterviewId(interview.id); setSelectedInterview(null) }}>View</button></td>
                </tr>
              ))}
              {!isLoading && !loadError && filteredInterviews.length === 0 && (
                <tr><td colSpan={7} className="tpo-interview-empty">No interviews are available for this college.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedInterviewId !== null && (
        <div className="tpo-interview-modal-overlay" onClick={closeDetails}>
          <div className="tpo-interview-modal" onClick={(event) => event.stopPropagation()}>
            <div className="tpo-interview-modal-header">
              <h2>Interview Details</h2>
              <button type="button" onClick={closeDetails} aria-label="Close details">×</button>
            </div>
            {isLoadingDetails ? (
              <p className="tpo-interview-unavailable" role="status">Loading interview details...</p>
            ) : detailError ? (
              <p className="tpo-interview-unavailable" role="alert">{detailError}</p>
            ) : selectedInterview ? (
              <div className="tpo-interview-details">
                <p><strong>Student:</strong> {selectedInterview.studentName}</p>
                <p><strong>Roll Number:</strong> {selectedInterview.rollNumber}</p>
                <p><strong>Company:</strong> {selectedInterview.company}</p>
                <p><strong>Job Role:</strong> {selectedInterview.jobTitle}</p>
                <p><strong>Round:</strong> {selectedInterview.round}</p>
                <p><strong>Starts:</strong> {formatDateTime(selectedInterview.startsAt)}</p>
                {selectedInterview.endsAt && <p><strong>Ends:</strong> {formatDateTime(selectedInterview.endsAt)}</p>}
                <p><strong>Mode:</strong> {selectedInterview.mode}</p>
                <p><strong>Interviewer:</strong> {selectedInterview.interviewer || 'Not provided'}</p>
                <p><strong>Status:</strong> {selectedInterview.status}</p>
                <p><strong>Meeting details:</strong> {selectedInterview.meetingDetails || 'Not provided'}</p>
              </div>
            ) : null}
            <button type="button" className="tpo-interview-close-btn" onClick={closeDetails}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default TPOInterviewList
