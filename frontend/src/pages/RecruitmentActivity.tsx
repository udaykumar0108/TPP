import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, requestJson } from '../api/client'
import HRSidebar from './HRSidebar'
import './RecruitmentActivity.css'

type InterviewStatus = 'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED'
type InterviewMode = 'Online' | 'Offline' | 'Phone'

type Interview = {
  id: number
  applicationId: number
  studentName: string
  jobTitle: string
  companyName: string
  roundName: string
  startsAt: string
  endsAt: string | null
  mode: InterviewMode
  meetingDetails: string | null
  interviewer: string | null
  notes: string | null
  status: InterviewStatus
}

type InterviewForm = {
  roundName: string
  startsAt: string
  endsAt: string
  mode: InterviewMode
  meetingDetails: string
  interviewer: string
  notes: string
}

const emptyForm: InterviewForm = {
  roundName: '',
  startsAt: '',
  endsAt: '',
  mode: 'Online',
  meetingDetails: '',
  interviewer: '',
  notes: '',
}

const statusOptions: InterviewStatus[] = ['SCHEDULED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED']

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Your sign-in session has expired. Please sign in again.'
    if (error.status === 403) return 'You do not have permission to access these interviews.'
    return error.message
  }
  return 'Unable to load recruitment activity. Please try again.'
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function toLocalDateTimeInput(value: string | null) {
  if (!value) return ''
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)
}

function RecruitmentActivity() {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [isRescheduling, setIsRescheduling] = useState(false)
  const [form, setForm] = useState<InterviewForm>(emptyForm)

  useEffect(() => {
    let active = true
    requestJson<Interview[]>('/api/interviews')
      .then((data) => {
        if (active) setInterviews(data)
      })
      .catch((error: unknown) => {
        if (active) setLoadError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [])

  const filteredInterviews = useMemo(() => {
    const term = search.trim().toLowerCase()
    return interviews.filter((interview) => {
      const matchesSearch = [
        interview.studentName,
        interview.companyName,
        interview.jobTitle,
        interview.roundName,
        interview.interviewer || '',
      ].some((value) => value.toLowerCase().includes(term))
      return matchesSearch && (statusFilter === 'ALL' || interview.status === statusFilter)
    })
  }, [interviews, search, statusFilter])

  const activeCount = interviews.filter((item) => item.status === 'SCHEDULED' || item.status === 'RESCHEDULED').length
  const completedCount = interviews.filter((item) => item.status === 'COMPLETED').length
  const cancelledCount = interviews.filter((item) => item.status === 'CANCELLED').length

  function beginReschedule(interview: Interview) {
    setForm({
      roundName: interview.roundName,
      startsAt: toLocalDateTimeInput(interview.startsAt),
      endsAt: toLocalDateTimeInput(interview.endsAt),
      mode: interview.mode,
      meetingDetails: interview.meetingDetails || '',
      interviewer: interview.interviewer || '',
      notes: interview.notes || '',
    })
    setActionError('')
    setIsRescheduling(true)
  }

  async function saveReschedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedInterview) return
    setBusyId(selectedInterview.id)
    setActionError('')
    try {
      const updated = await requestJson<Interview>(`/api/interviews/${selectedInterview.id}`, {
        method: 'PATCH',
        body: {
          roundName: form.roundName.trim(),
          startsAt: new Date(form.startsAt).toISOString(),
          endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
          mode: form.mode,
          meetingDetails: form.meetingDetails.trim() || null,
          interviewer: form.interviewer.trim() || null,
          notes: form.notes.trim() || null,
        },
      })
      setInterviews((current) => current.map((item) => item.id === updated.id ? updated : item))
      setSelectedInterview(updated)
      setIsRescheduling(false)
      setNotice(`Interview with ${updated.studentName} was rescheduled.`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to reschedule interview.')
    } finally {
      setBusyId(null)
    }
  }

  async function updateStatus(action: 'cancel' | 'complete') {
    if (!selectedInterview || busyId !== null) return
    if (action === 'cancel' && !window.confirm('Cancel this interview?')) return
    setBusyId(selectedInterview.id)
    setActionError('')
    try {
      const updated = await requestJson<Interview>(
        `/api/interviews/${selectedInterview.id}/${action}`,
        { method: 'POST' },
      )
      setInterviews((current) => current.map((item) => item.id === updated.id ? updated : item))
      setSelectedInterview(updated)
      setNotice(action === 'cancel' ? 'Interview cancelled.' : 'Interview marked complete.')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update interview.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="recruitment-activity-page">
      <HRSidebar activePage="activity" className="recruitment-activity-sidebar" />
      <main className="recruitment-activity-main">
        <header className="recruitment-activity-header">
          <div>
            <p className="recruitment-activity-eyebrow">HR PORTAL / RECRUITMENT</p>
            <h1>Recruitment Activity</h1>
            <p>Track interview schedules and outcomes for your company’s applicants.</p>
          </div>
          <a href="/job-application-management.html">Review applications</a>
        </header>

        <section className="recruitment-activity-stats" aria-label="Interview activity summary">
          <article><span>Total Interviews</span><strong>{isLoading || loadError ? '—' : interviews.length}</strong></article>
          <article><span>Scheduled</span><strong>{isLoading || loadError ? '—' : activeCount}</strong></article>
          <article><span>Completed</span><strong>{isLoading || loadError ? '—' : completedCount}</strong></article>
          <article><span>Cancelled</span><strong>{isLoading || loadError ? '—' : cancelledCount}</strong></article>
        </section>

        <section className="recruitment-activity-panel">
          <div className="recruitment-activity-panel-heading">
            <div>
              <h2>Interview activity</h2>
              <p>Schedules created from your company’s applications appear here.</p>
            </div>
            <span>{isLoading || loadError ? '—' : `${filteredInterviews.length} result(s)`}</span>
          </div>
          <div className="recruitment-activity-filters">
            <label>
              <span>Search interviews</span>
              <input
                type="search"
                placeholder="Search applicant, job, round or interviewer"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label>
              <span>Status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">All statuses</option>
                {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
          </div>

          {isLoading && <p className="recruitment-activity-message" role="status">Loading recruitment activity…</p>}
          {!isLoading && loadError && (
            <div className="recruitment-activity-message error" role="alert">
              <span>{loadError}</span>
              <button type="button" onClick={() => window.location.reload()}>Retry</button>
            </div>
          )}
          {notice && <p className="recruitment-activity-message" role="status">{notice}</p>}

          <div className="recruitment-activity-table-wrap">
            <table className="recruitment-activity-table">
              <thead>
                <tr><th>Applicant</th><th>Company &amp; Job</th><th>Interview round</th><th>Date &amp; time</th><th>Mode</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {!isLoading && !loadError && filteredInterviews.map((interview) => (
                  <tr key={interview.id}>
                    <td>{interview.studentName}</td>
                    <td><strong>{interview.companyName}</strong><small>{interview.jobTitle}</small></td>
                    <td>{interview.roundName}</td>
                    <td>{formatDateTime(interview.startsAt)}</td>
                    <td>{interview.mode}</td>
                    <td><span className={`recruitment-activity-status ${interview.status.toLowerCase()}`}>{interview.status}</span></td>
                    <td><button type="button" onClick={() => { setSelectedInterview(interview); setActionError(''); setIsRescheduling(false) }}>Manage</button></td>
                  </tr>
                ))}
                {!isLoading && !loadError && filteredInterviews.length === 0 && (
                  <tr><td className="recruitment-activity-empty" colSpan={7}>
                    <strong>No interview activity found</strong>
                    <span>Schedule an interview from an applicant’s details to see it here.</span>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {selectedInterview && (
        <div className="recruitment-activity-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setSelectedInterview(null)
            setIsRescheduling(false)
          }
        }}>
          <section className="recruitment-activity-modal" role="dialog" aria-modal="true" aria-labelledby="activity-modal-title">
            <header>
              <div>
                <p>INTERVIEW DETAILS</p>
                <h2 id="activity-modal-title">{selectedInterview.studentName}</h2>
              </div>
              <button type="button" aria-label="Close interview details" onClick={() => { setSelectedInterview(null); setIsRescheduling(false) }}>×</button>
            </header>
            <div className="recruitment-activity-details">
              <div><span>Company / Job</span><strong>{selectedInterview.companyName} · {selectedInterview.jobTitle}</strong></div>
              <div><span>Round / Status</span><strong>{selectedInterview.roundName} · {selectedInterview.status}</strong></div>
              <div><span>Starts</span><strong>{formatDateTime(selectedInterview.startsAt)}</strong></div>
              <div><span>Ends</span><strong>{selectedInterview.endsAt ? formatDateTime(selectedInterview.endsAt) : 'Not specified'}</strong></div>
              <div><span>Mode</span><strong>{selectedInterview.mode}</strong></div>
              <div><span>Interviewer</span><strong>{selectedInterview.interviewer || 'Not specified'}</strong></div>
              {selectedInterview.meetingDetails && <div className="wide"><span>Meeting details</span><strong>{selectedInterview.meetingDetails}</strong></div>}
              {selectedInterview.notes && <div className="wide"><span>Notes</span><strong>{selectedInterview.notes}</strong></div>}
            </div>

            {isRescheduling && (
              <form className="recruitment-activity-form" onSubmit={(event) => void saveReschedule(event)}>
                <h3>Reschedule interview</h3>
                <label><span>Round name</span><input required maxLength={150} value={form.roundName} onChange={(event) => setForm((current) => ({ ...current, roundName: event.target.value }))} /></label>
                <div className="recruitment-activity-form-grid">
                  <label><span>Starts</span><input type="datetime-local" required value={form.startsAt} onChange={(event) => setForm((current) => ({ ...current, startsAt: event.target.value }))} /></label>
                  <label><span>Ends</span><input type="datetime-local" min={form.startsAt || undefined} value={form.endsAt} onChange={(event) => setForm((current) => ({ ...current, endsAt: event.target.value }))} /></label>
                </div>
                <div className="recruitment-activity-form-grid">
                  <label><span>Mode</span><select value={form.mode} onChange={(event) => setForm((current) => ({ ...current, mode: event.target.value as InterviewMode }))}><option>Online</option><option>Offline</option><option>Phone</option></select></label>
                  <label><span>Interviewer</span><input maxLength={200} value={form.interviewer} onChange={(event) => setForm((current) => ({ ...current, interviewer: event.target.value }))} /></label>
                </div>
                <label><span>Meeting link or location</span><input maxLength={2048} value={form.meetingDetails} onChange={(event) => setForm((current) => ({ ...current, meetingDetails: event.target.value }))} /></label>
                <label><span>Notes</span><textarea rows={3} maxLength={5000} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} /></label>
                <div className="recruitment-activity-modal-actions">
                  <button type="button" disabled={busyId !== null} onClick={() => setIsRescheduling(false)}>Back</button>
                  <button type="submit" disabled={busyId !== null}>{busyId !== null ? 'Saving…' : 'Save changes'}</button>
                </div>
              </form>
            )}

            {actionError && <p className="recruitment-activity-action-error" role="alert">{actionError}</p>}
            {!isRescheduling && (
              <div className="recruitment-activity-modal-actions">
                {(selectedInterview.status === 'SCHEDULED' || selectedInterview.status === 'RESCHEDULED') && (
                  <>
                    <button type="button" disabled={busyId !== null} onClick={() => beginReschedule(selectedInterview)}>Reschedule</button>
                    <button type="button" className="danger" disabled={busyId !== null} onClick={() => void updateStatus('cancel')}>Cancel interview</button>
                    <button type="button" className="primary" disabled={busyId !== null} onClick={() => void updateStatus('complete')}>Mark complete</button>
                  </>
                )}
                <a href="/job-application-management.html">Open applications</a>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default RecruitmentActivity
