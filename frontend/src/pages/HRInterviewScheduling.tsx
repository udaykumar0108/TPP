
import { useState, useEffect, useCallback } from 'react'
import type { FormEvent } from 'react'
import { API_BASE_URL } from '../config/apiBase'
import './HRInterviewScheduling.css'

const API_URL = `${API_BASE_URL}/api/interviews`

type InterviewStatus = 'Scheduled' | 'Completed' | 'Cancelled'
type InterviewMode = 'Online' | 'Offline' | 'Phone'

type Interview = {
  id: number
  candidate: string
  jobRole: string
  round: string
  date: string
  startTime: string
  endTime: string
  mode: InterviewMode
  meetingInfo: string
  interviewer: string
  interviewerEmail: string
  notes: string
  cohort: string
  status: InterviewStatus
}

const emptyForm = {
  candidate: '',
  jobRole: '',
  round: '',
  date: '',
  startTime: '',
  endTime: '',
  mode: 'Online' as InterviewMode,
  meetingInfo: '',
  interviewer: '',
  interviewerEmail: '',
  notes: '',
  cohort: 'CSE-2026',
}

function formatInterview(item: any): Interview {
  return {
    id: item.id,
    candidate: item.candidate,
    jobRole: item.job_role,
    round: item.interview_round,
    date: item.date,
    startTime: item.start_time?.slice(0, 5) || '',
    endTime: item.end_time?.slice(0, 5) || '',
    mode: item.mode,
    meetingInfo: item.meeting_info || '',
    interviewer: item.interviewer || '',
    interviewerEmail: item.interviewer_email || '',
    notes: item.notes || '',
    cohort: item.cohort || '',
    status: item.status,
  }
}

async function getApiError(response: Response): Promise<string> {
  try {
    const data = await response.json()

    if (Array.isArray(data.detail)) {
      return data.detail
        .map((item: any) => item.msg)
        .join(', ')
    }

    return data.detail || data.message || 'Something went wrong.'
  } catch {
    return `Request failed with status ${response.status}.`
  }
}

function HRInterviewScheduling() {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [loading, setLoading] = useState(true)

  const [activeTab, setActiveTab] = useState('list')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedInterview, setSelectedInterview] =
    useState<Interview | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState(emptyForm)

  // GET: Load interviews from the backend
  const loadInterviews = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/`)

      if (!response.ok) {
        throw new Error(await getApiError(response))
      }

      const data = await response.json()

      if (!Array.isArray(data)) {
        throw new Error('Invalid interview data received from backend.')
      }

      const formattedInterviews: Interview[] = data.map(formatInterview)

      setInterviews(formattedInterviews)

      return formattedInterviews
    } catch (error) {
      console.error('Error loading interviews:', error)
      throw error
    }
  }, [])

  useEffect(() => {
    const fetchData = async () => {
      try {
        await loadInterviews()
      } catch {
        alert('Unable to load interviews. Please check whether the backend is running.')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [loadInterviews])

  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const openNewInterview = () => {
    resetForm()
    setSelectedInterview(null)
    setActiveTab('schedule')
  }

  // POST: Create interview
  // PUT: Update/reschedule interview
  const saveInterview = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (
      !form.candidate.trim() ||
      !form.jobRole.trim() ||
      !form.round ||
      !form.date ||
      !form.startTime ||
      !form.endTime ||
      !form.meetingInfo.trim()
    ) {
      alert('Please fill all required fields.')
      return
    }

    // Optional interviewer email validation
    if (
      form.interviewerEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.interviewerEmail.trim())
    ) {
      alert('Please enter a valid interviewer email address.')
      return
    }

    if (form.endTime <= form.startTime) {
      alert('End time must be later than start time.')
      return
    }

    const selectedDate = new Date(`${form.date}T${form.startTime}`)

    if (selectedDate <= new Date()) {
      alert('Please select a future interview date and time.')
      return
    }

    if (form.mode === 'Online') {
      try {
        const meetingUrl = new URL(form.meetingInfo)

        if (!['http:', 'https:'].includes(meetingUrl.protocol)) {
          throw new Error('Invalid URL')
        }
      } catch {
        alert('Please enter a valid Online meeting link starting with http:// or https://.')
        return
      }
    }

    if (
      form.mode === 'Phone' &&
      !/^[0-9+\-\s()]{7,20}$/.test(form.meetingInfo.trim())
    ) {
      alert('Please enter a valid phone number for the Phone interview.')
      return
    }

    // Frontend conflict validation
    const hasConflict = interviews.some(interview => {
      if (
        interview.id === editingId ||
        interview.status === 'Cancelled' ||
        interview.date !== form.date
      ) {
        return false
      }

      const sameInterviewer =
        form.interviewer.trim() !== '' &&
        interview.interviewer.trim().toLowerCase() ===
          form.interviewer.trim().toLowerCase()

      const sameCandidate =
        interview.candidate.trim().toLowerCase() ===
        form.candidate.trim().toLowerCase()

      const overlappingTime =
        form.startTime < interview.endTime &&
        form.endTime > interview.startTime

      return overlappingTime && (sameInterviewer || sameCandidate)
    })

    if (hasConflict) {
      alert('This candidate or interviewer already has an interview during this time.')
      return
    }

    // Convert frontend field names into backend field names
    const payload = {
      candidate: form.candidate.trim(),
      job_role: form.jobRole.trim(),
      interview_round: form.round,
      date: form.date,
      start_time: form.startTime,
      end_time: form.endTime,
      mode: form.mode,
      meeting_info: form.meetingInfo.trim(),
      interviewer: form.interviewer.trim() || null,
      interviewer_email: form.interviewerEmail.trim() || null,
      cohort: form.cohort || null,
      notes: form.notes.trim() || null,
    }

    try {
      const isEditing = editingId !== null

      const response = await fetch(
        isEditing ? `${API_URL}/${editingId}` : `${API_URL}/`,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        }
      )

      if (!response.ok) {
        throw new Error(await getApiError(response))
      }

      await loadInterviews()

      alert(
        isEditing
          ? 'Interview rescheduled successfully!'
          : 'Interview scheduled successfully!'
      )

      resetForm()
      setActiveTab('list')
      setSelectedInterview(null)
    } catch (error) {
      console.error('Error saving interview:', error)
      alert(
        error instanceof Error
          ? error.message
          : 'Unable to save interview. Please try again.'
      )
    }
  }

  const rescheduleInterview = (interview: Interview) => {
    setForm({
      candidate: interview.candidate,
      jobRole: interview.jobRole,
      round: interview.round,
      date: interview.date,
      startTime: interview.startTime,
      endTime: interview.endTime,
      mode: interview.mode,
      meetingInfo: interview.meetingInfo,
      interviewer: interview.interviewer,
      interviewerEmail: interview.interviewerEmail,
      notes: interview.notes,
      cohort: interview.cohort,
    })

    setEditingId(interview.id)
    setSelectedInterview(null)
    setActiveTab('schedule')
  }

  // POST: Cancel interview
  const cancelInterview = async (id: number) => {
    if (!window.confirm('Are you sure you want to cancel this interview?')) {
      return
    }

    try {
      const response = await fetch(`${API_URL}/${id}/cancel`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(await getApiError(response))
      }

      await loadInterviews()

      setSelectedInterview(null)

      alert('Interview cancelled successfully.')
    } catch (error) {
      console.error('Error cancelling interview:', error)
      alert(
        error instanceof Error
          ? error.message
          : 'Unable to cancel interview.'
      )
    }
  }

  // POST: Complete interview
  const completeInterview = async (id: number) => {
    try {
      const response = await fetch(`${API_URL}/${id}/complete`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(await getApiError(response))
      }

      const updatedInterviews = await loadInterviews()

      const updatedInterview = updatedInterviews.find(
        interview => interview.id === id
      )

      setSelectedInterview(updatedInterview || null)

      alert('Interview marked as completed.')
    } catch (error) {
      console.error('Error completing interview:', error)
      alert(
        error instanceof Error
          ? error.message
          : 'Unable to complete interview.'
      )
    }
  }

  const filteredInterviews = interviews.filter(interview => {
    const matchesSearch =
      interview.candidate.toLowerCase().includes(search.toLowerCase()) ||
      interview.jobRole.toLowerCase().includes(search.toLowerCase())

    const matchesStatus =
      statusFilter === 'All' || interview.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const formatDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)

    return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const showDetails = (interview: Interview) => (
    <div className="hr-interview-details">
      <button
        className="hr-back-btn"
        onClick={() => setSelectedInterview(null)}
      >
        ← Back
      </button>

      <h2>Interview Details</h2>

      <div className="hr-details-grid">
        <p><strong>Candidate:</strong> {interview.candidate}</p>
        <p><strong>Job Role:</strong> {interview.jobRole}</p>
        <p><strong>Interview Round:</strong> {interview.round}</p>
        <p><strong>Date:</strong> {formatDate(interview.date)}</p>
        <p><strong>Start Time:</strong> {formatTime(interview.startTime)}</p>
        <p><strong>End Time:</strong> {formatTime(interview.endTime)}</p>
        <p><strong>Mode:</strong> {interview.mode}</p>
        <p><strong>Meeting Link / Location:</strong> {interview.meetingInfo}</p>
        <p><strong>Interviewer:</strong> {interview.interviewer || 'Not assigned'}</p>
        <p><strong>Interviewer Email:</strong> {interview.interviewerEmail || 'Not provided'}</p>
        <p><strong>Cohort:</strong> {interview.cohort}</p>
        <p><strong>Status:</strong> {interview.status}</p>
        <p className="hr-notes">
          <strong>Notes:</strong> {interview.notes || 'No notes added'}
        </p>
      </div>

      {interview.status === 'Scheduled' && (
        <div className="hr-detail-actions">
          <button
            className="hr-primary-btn"
            onClick={() => rescheduleInterview(interview)}
          >
            Reschedule
          </button>

          <button
            className="hr-complete-btn"
            onClick={() => completeInterview(interview.id)}
          >
            Mark Completed
          </button>

          <button
            className="hr-danger-btn"
            onClick={() => cancelInterview(interview.id)}
          >
            Cancel Interview
          </button>
        </div>
      )}
    </div>
  )

  const renderTable = (items: Interview[]) => (
    <div className="hr-table-wrapper">
      <table className="hr-interview-table">
        <thead>
          <tr>
            <th>Candidate</th>
            <th>Job Role</th>
            <th>Round</th>
            <th>Date</th>
            <th>Time</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {items.map(interview => (
            <tr key={interview.id}>
              <td>{interview.candidate}</td>
              <td>{interview.jobRole}</td>
              <td>{interview.round}</td>
              <td>{formatDate(interview.date)}</td>
              <td>
                {formatTime(interview.startTime)} - {formatTime(interview.endTime)}
              </td>
              <td>
                <span className={`hr-status ${interview.status.toLowerCase()}`}>
                  {interview.status}
                </span>
              </td>
              <td>
                <button
                  className="hr-view-btn"
                  onClick={() => setSelectedInterview(interview)}
                >
                  View Details
                </button>
              </td>
            </tr>
          ))}

          {items.length === 0 && (
            <tr>
              <td colSpan={7} className="hr-empty-state">
                No interviews found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )

  return (
    <div className="hr-interview-page">
      <div className="hr-interview-header">
        <div>
          <h1>Interview Scheduling</h1>
          <p>Manage candidate interviews and schedules</p>
        </div>

        <button className="hr-primary-btn" onClick={openNewInterview}>
          + Schedule Interview
        </button>
      </div>

      <div className="hr-interview-stats">
        <div className="hr-stat-card">
          <span>Total Interviews</span>
          <h2>{interviews.length}</h2>
        </div>

        <div className="hr-stat-card">
          <span>Scheduled</span>
          <h2>{interviews.filter(i => i.status === 'Scheduled').length}</h2>
        </div>

        <div className="hr-stat-card">
          <span>Completed</span>
          <h2>{interviews.filter(i => i.status === 'Completed').length}</h2>
        </div>

        <div className="hr-stat-card">
          <span>Cancelled</span>
          <h2>{interviews.filter(i => i.status === 'Cancelled').length}</h2>
        </div>
      </div>

      <div className="hr-interview-tabs">
        <button
          className={activeTab === 'list' ? 'active' : ''}
          onClick={() => {
            setActiveTab('list')
            setSelectedInterview(null)
          }}
        >
          Interview List
        </button>

        <button
          className={activeTab === 'schedule' ? 'active' : ''}
          onClick={() => {
            resetForm()
            setSelectedInterview(null)
            setActiveTab('schedule')
          }}
        >
          Schedule Interview
        </button>
      </div>

      {activeTab === 'list' && (
        selectedInterview ? (
          showDetails(selectedInterview)
        ) : (
          <div className="hr-interview-list">
            <div className="hr-filter-bar">
              <input
                type="text"
                placeholder="Search candidate or job role..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            {loading ? (
              <p>Loading interviews...</p>
            ) : (
              renderTable(filteredInterviews)
            )}
          </div>
        )
      )}

      {activeTab === 'schedule' && (
        <div className="hr-schedule-card">
          <h2>
            {editingId !== null ? 'Reschedule Interview' : 'Schedule New Interview'}
          </h2>

          <form onSubmit={saveInterview}>
            <div className="hr-form-grid">
              <label>
                Candidate *
                <input
                  type="text"
                  required
                  placeholder="Enter candidate name"
                  value={form.candidate}
                  onChange={e => updateField('candidate', e.target.value)}
                />
              </label>

              <label>
                Job *
                <select
                  required
                  value={form.jobRole}
                  onChange={e => updateField('jobRole', e.target.value)}
                >
                  <option value="">Select Job</option>
                  <option>Frontend Developer</option>
                  <option>Backend Developer</option>
                  <option>Full Stack Developer</option>
                  <option>Java Developer</option>
                  <option>UI/UX Designer</option>
                  <option>Data Analyst</option>
                </select>
              </label>

              <label>
                Interview Round *
                <select
                  required
                  value={form.round}
                  onChange={e => updateField('round', e.target.value)}
                >
                  <option value="">Select Round</option>
                  <option>HR Round</option>
                  <option>Technical Round</option>
                  <option>Technical Round 2</option>
                  <option>Managerial Round</option>
                  <option>Final Round</option>
                </select>
              </label>

              <label>
                Date *
                <input
                  type="date"
                  required
                  min={new Date().toLocaleDateString('en-CA')}
                  value={form.date}
                  onChange={e => updateField('date', e.target.value)}
                />
              </label>

              <label>
                Start Time *
                <input
                  type="time"
                  required
                  value={form.startTime}
                  onChange={e => updateField('startTime', e.target.value)}
                />
              </label>

              <label>
                End Time *
                <input
                  type="time"
                  required
                  value={form.endTime}
                  onChange={e => updateField('endTime', e.target.value)}
                />
              </label>

              <label>
                Mode *
                <select
                  required
                  value={form.mode}
                  onChange={e => updateField('mode', e.target.value)}
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                  <option value="Phone">Phone</option>
                </select>
              </label>

              <label>
                {form.mode === 'Online'
                  ? 'Meeting Link *'
                  : form.mode === 'Offline'
                    ? 'Location *'
                    : 'Phone Number *'}

                <input
                  type={form.mode === 'Online' ? 'url' : 'text'}
                  required
                  placeholder={
                    form.mode === 'Online'
                      ? 'https://meet.google.com/...'
                      : form.mode === 'Offline'
                        ? 'Enter interview location'
                        : 'Enter phone number'
                  }
                  value={form.meetingInfo}
                  onChange={e => updateField('meetingInfo', e.target.value)}
                />
              </label>

              <label>
                Interviewer (Optional)
                <input
                  type="text"
                  placeholder="Enter interviewer name"
                  value={form.interviewer}
                  onChange={e => updateField('interviewer', e.target.value)}
                />
              </label>

              <label>
                Interviewer Email (Optional)
                <input
                  type="email"
                  placeholder="Enter interviewer email"
                  value={form.interviewerEmail}
                  onChange={e => updateField('interviewerEmail', e.target.value)}
                />
              </label>

              <label>
                Cohort
                <select
                  value={form.cohort}
                  onChange={e => updateField('cohort', e.target.value)}
                >
                  <option value="CSE-2026">CSE-2026</option>
                  <option value="IT-2026">IT-2026</option>
                  <option value="ECE-2026">ECE-2026</option>
                </select>
              </label>

              <label className="hr-full-width">
                Notes (Optional)
                <textarea
                  rows={3}
                  placeholder="Enter interview instructions or notes"
                  value={form.notes}
                  onChange={e => updateField('notes', e.target.value)}
                />
              </label>
            </div>

            <div className="hr-form-actions">
              <button type="submit" className="hr-primary-btn">
                {editingId !== null ? 'Save Changes' : 'Schedule Interview'}
              </button>

              <button
                type="button"
                className="hr-secondary-btn"
                onClick={() => {
                  resetForm()
                  setActiveTab('list')
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default HRInterviewScheduling
