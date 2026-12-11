

import { useEffect, useState } from 'react'
import type { Opportunity } from './OpportunityParticipation'
import type { ApplicationStatus, ParticipationStatus } from '../App'

type Props = {
  opportunities: Opportunity[]
  setOpportunities: React.Dispatch<React.SetStateAction<Opportunity[]>>
  registered: number[]
  applicationStatuses: ApplicationStatus
  setApplicationStatuses: React.Dispatch<
    React.SetStateAction<ApplicationStatus>
  >
  participationStatuses: ParticipationStatus
  setParticipationStatuses: React.Dispatch<
    React.SetStateAction<ParticipationStatus>
  >
}

type Participant = {
  id: number
  student_id: number
  provider_id: number
  opportunity_type: string
  opportunity_id: number
  status: 'Pending' | 'Approved' | 'Rejected'
  attendance_status: 'Not Marked' | 'Present' | 'Absent'
  progress: number
  is_completed: boolean
  certificate_reference?: string | null
}

const API = 'http://127.0.0.1:8000'
const PROVIDER_ID = 1

function TPODashboard({
  opportunities,
  setOpportunities,
}: Props) {
  const [title, setTitle] = useState('')
  const [company, setCompany] = useState('')
  const [type, setType] = useState('Internship')
  const [location, setLocation] = useState('')
  const [deadline, setDeadline] = useState('')
  const [search, setSearch] = useState('')
  const [participants, setParticipants] = useState<Participant[]>([])
  const [loading, setLoading] = useState(true)

  const inputStyle =
    'w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 bg-white'

  // Load provider registrations from the backend
  const loadParticipants = async () => {
    try {
      const response = await fetch(
        `${API}/api/providers/me/participants?provider_id=${PROVIDER_ID}`
      )

      if (!response.ok) {
        throw new Error('Could not load participants')
      }

      const data = await response.json()
      setParticipants(data)
    } catch (error) {
      console.error(error)
      alert('Could not load student registrations.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadParticipants()
  }, [])

  // Add opportunity to PostgreSQL
  const addOpportunity = async () => {
    if (!title.trim() || !company.trim() || !location.trim() || !deadline) {
      alert('Please fill all the fields')
      return
    }

    try {
      const response = await fetch(`${API}/api/opportunities/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: title.trim(),
          company: company.trim(),
          type,
          location: location.trim(),
          deadline,
          description: `${title} opportunity at ${company}.`,
          provider_id: PROVIDER_ID,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Unable to add opportunity')
      }

      const data = await response.json()

      const newOpportunity: Opportunity = {
        id: data.id,
        title: data.title,
        company: data.company,
        type: data.type,
        location: data.location || 'Not specified',
        deadline: data.deadline,
        description: data.description || '',
      }

      setOpportunities(previous => [...previous, newOpportunity])

      setTitle('')
      setCompany('')
      setType('Internship')
      setLocation('')
      setDeadline('')

      alert('Opportunity added successfully!')
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Something went wrong')
    }
  }

  // Delete opportunity from PostgreSQL
  const deleteOpportunity = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this opportunity?')) {
      return
    }

    try {
      const response = await fetch(`${API}/api/opportunities/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Unable to delete opportunity')
      }

      setOpportunities(previous =>
        previous.filter(item => item.id !== id)
      )

      alert('Opportunity deleted successfully!')
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Something went wrong')
    }
  }

  // Approve or reject a student registration
  const updateStatus = async (
    participationId: number,
    status: 'Approved' | 'Rejected'
  ) => {
    try {
      const response = await fetch(
        `${API}/api/participations/${participationId}/status?provider_id=${PROVIDER_ID}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status }),
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Unable to update application')
      }

      await loadParticipants()
      alert(`Application ${status.toLowerCase()} successfully!`)
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Something went wrong')
    }
  }

  // Update attendance
  const updateAttendance = async (
    participationId: number,
    attendance: 'Present' | 'Absent'
  ) => {
    try {
      const response = await fetch(
        `${API}/api/participations/${participationId}/attendance?provider_id=${PROVIDER_ID}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            attendance_status: attendance,
          }),
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Unable to update attendance')
      }

      await loadParticipants()
      alert(`Attendance marked as ${attendance}!`)
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Something went wrong')
    }
  }

  // Complete a program and save certificate reference
  const updateCompletion = async (participationId: number) => {
    const certificateReference = window.prompt(
      'Enter certificate reference:'
    )

    if (certificateReference === null) return

    try {
      const response = await fetch(
        `${API}/api/participations/${participationId}/complete?provider_id=${PROVIDER_ID}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            progress: 100,
            certificate_reference: certificateReference,
            notes: 'Successfully completed the program',
          }),
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Unable to complete program')
      }

      await loadParticipants()
      alert('Program completed successfully!')
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Something went wrong')
    }
  }

  const participantRows = participants
    .map(participant => ({
      ...participant,
      opportunity: opportunities.find(
        item => item.id === participant.opportunity_id
      ),
    }))
    .filter(item => item.opportunity)

  const filteredRegistrations = participantRows.filter(item => {
    const opportunity = item.opportunity!
    const searchText = search.toLowerCase()

    return (
      opportunity.title.toLowerCase().includes(searchText) ||
      opportunity.company.toLowerCase().includes(searchText) ||
      opportunity.type.toLowerCase().includes(searchText) ||
      String(item.student_id).includes(searchText) ||
      String(item.id).includes(searchText) ||
      item.status.toLowerCase().includes(searchText) ||
      item.attendance_status.toLowerCase().includes(searchText)
    )
  })

  const pendingCount = participants.filter(
    item => item.status === 'Pending'
  ).length

  const approvedCount = participants.filter(
    item => item.status === 'Approved'
  ).length

  const rejectedCount = participants.filter(
    item => item.status === 'Rejected'
  ).length

  const completedCount = participants.filter(
    item => item.is_completed
  ).length

  const statusStyle = (status: string) => {
    if (
      status === 'Approved' ||
      status === 'Present' ||
      status === 'Completed'
    ) {
      return 'bg-green-100 text-green-700'
    }

    if (status === 'Rejected' || status === 'Absent') {
      return 'bg-red-100 text-red-700'
    }

    return 'bg-orange-100 text-orange-700'
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-white px-6 md:px-10 py-7 shadow-sm">
        <p className="text-blue-600 font-semibold text-sm mb-2">
          ADMINISTRATION PORTAL
        </p>
        <h1 className="text-3xl font-bold text-slate-800">
          TPO Admin Dashboard
        </h1>
        <p className="text-slate-500 mt-2">
          Manage opportunities, applications, attendance and completion.
        </p>
      </header>

      <div className="max-w-7xl mx-auto p-6 md:p-10">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-10">
          <div className="bg-white rounded-2xl border p-6">
            <p className="text-slate-500 font-medium">Total Opportunities</p>
            <h2 className="text-3xl font-bold text-blue-950 mt-3">
              {opportunities.length}
            </h2>
            <p className="text-2xl mt-3">💼</p>
          </div>

          <div className="bg-white rounded-2xl border p-6">
            <p className="text-slate-500 font-medium">Total Registrations</p>
            <h2 className="text-3xl font-bold text-green-600 mt-3">
              {participants.length}
            </h2>
            <p className="text-2xl mt-3">👨‍🎓</p>
          </div>

          <div className="bg-white rounded-2xl border p-6">
            <p className="text-slate-500 font-medium">Pending Applications</p>
            <h2 className="text-3xl font-bold text-orange-500 mt-3">
              {pendingCount}
            </h2>
            <p className="text-2xl mt-3">⏳</p>
          </div>

          <div className="bg-white rounded-2xl border p-6">
            <p className="text-slate-500 font-medium">Completed Programs</p>
            <h2 className="text-3xl font-bold text-purple-600 mt-3">
              {completedCount}
            </h2>
            <p className="text-2xl mt-3">🏆</p>
          </div>
        </div>

        {/* Add Opportunity */}
        <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8">
          <h2 className="text-2xl font-bold text-slate-800">
            Add New Opportunity
          </h2>
          <p className="text-slate-500 mt-2 mb-6">
            Publish a new opportunity for students.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Opportunity Title"
              className={inputStyle}
            />

            <input
              value={company}
              onChange={e => setCompany(e.target.value)}
              placeholder="Company Name"
              className={inputStyle}
            />

            <select
              value={type}
              onChange={e => setType(e.target.value)}
              className={inputStyle}
            >
              <option>Internship</option>
              <option>Job</option>
              <option>Workshop</option>
            </select>

            <input
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="Location"
              className={inputStyle}
            />

            <input
              type="date"
              value={deadline}
              onChange={e => setDeadline(e.target.value)}
              className={inputStyle}
            />
          </div>

          <button
            onClick={addOpportunity}
            className="mt-7 bg-blue-950 hover:bg-blue-800 text-white px-7 py-3 rounded-xl font-semibold"
          >
            + Add Opportunity
          </button>
        </div>

        {/* Manage Opportunities */}
        <div className="mt-10">
          <h2 className="text-2xl font-bold text-slate-800 mb-2">
            Manage Opportunities
          </h2>
          <p className="text-slate-500 mb-6">
            View and manage published opportunities.
          </p>

          {opportunities.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl text-center text-slate-500">
              No opportunities added yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {opportunities.map(item => (
                <div
                  key={item.id}
                  className="bg-white p-6 rounded-2xl border shadow-sm"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <h3 className="font-bold text-lg text-slate-800">
                        {item.title}
                      </h3>
                      <p className="text-blue-700 font-semibold mt-2">
                        {item.company}
                      </p>
                    </div>
                    <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-3 py-2 rounded-full">
                      {item.type}
                    </span>
                  </div>

                  <div className="mt-5 space-y-3 text-sm text-slate-500">
                    <p>📍 Location: {item.location}</p>
                    <p>📅 Deadline: {item.deadline}</p>
                  </div>

                  <button
                    onClick={() => deleteOpportunity(item.id)}
                    className="mt-6 w-full bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 py-3 rounded-xl font-semibold"
                  >
                    Delete Opportunity
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Participant Management */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-slate-800">
            Provider Participant List
          </h2>
          <p className="text-slate-500 mt-2 mb-6">
            View registrations and manage applications, attendance and completion.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-5">
              <p className="text-orange-700 font-medium">Pending</p>
              <h3 className="text-2xl font-bold text-orange-700 mt-2">
                {pendingCount}
              </h3>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-xl p-5">
              <p className="text-green-700 font-medium">Approved</p>
              <h3 className="text-2xl font-bold text-green-700 mt-2">
                {approvedCount}
              </h3>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-xl p-5">
              <p className="text-red-700 font-medium">Rejected</p>
              <h3 className="text-2xl font-bold text-red-700 mt-2">
                {rejectedCount}
              </h3>
            </div>

            <div className="bg-purple-50 border border-purple-200 rounded-xl p-5">
              <p className="text-purple-700 font-medium">Completed</p>
              <h3 className="text-2xl font-bold text-purple-700 mt-2">
                {completedCount}
              </h3>
            </div>
          </div>

          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="🔍 Search by student ID, opportunity or status..."
            className={`${inputStyle} mb-6`}
          />

          {loading ? (
            <div className="bg-white p-10 rounded-2xl border text-center text-slate-500">
              Loading registrations...
            </div>
          ) : filteredRegistrations.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border text-center text-slate-500">
              <p className="text-4xl mb-3">👨‍🎓</p>
              No matching registrations found.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRegistrations.map(item => {
                const opportunity = item.opportunity!

                return (
                  <div
                    key={item.id}
                    className="bg-white p-6 rounded-2xl border shadow-sm"
                  >
                    <div className="flex flex-col md:flex-row justify-between gap-5">
                      <div>
                        <p className="text-xs font-semibold text-blue-600 mb-2">
                          PARTICIPANT REGISTRATION
                        </p>

                        <h3 className="font-bold text-lg text-slate-800">
                          {opportunity.title}
                        </h3>

                        <p className="text-blue-700 font-medium mt-2">
                          {opportunity.company}
                        </p>

                        <div className="text-sm text-slate-500 mt-3 space-y-2">
                          <p>🎓 Student ID: {item.student_id}</p>
                          <p>📍 Location: {opportunity.location}</p>
                          <p>📅 Deadline: {opportunity.deadline}</p>
                          <p>📌 Type: {item.opportunity_type}</p>
                          <p>🆔 Participation ID: {item.id}</p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 md:min-w-56">
                        <span className={`px-4 py-2 rounded-xl text-center font-semibold ${statusStyle(item.status)}`}>
                          Application: {item.status}
                        </span>

                        {item.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => updateStatus(item.id, 'Approved')}
                              className="bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-xl font-semibold"
                            >
                              ✓ Approve Application
                            </button>

                            <button
                              onClick={() => updateStatus(item.id, 'Rejected')}
                              className="bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 px-4 py-3 rounded-xl font-semibold"
                            >
                              ✕ Reject Application
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {item.status === 'Approved' && (
                      <div className="mt-6 border-t pt-5">
                        <h4 className="font-bold text-slate-800 mb-4">
                          Attendance and Completion Management
                        </h4>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-slate-500 mb-2">
                              Attendance
                            </p>
                            <span className={`inline-block px-4 py-2 rounded-lg font-semibold ${statusStyle(item.attendance_status)}`}>
                              {item.attendance_status}
                            </span>
                            <div className="flex gap-2 mt-3">
                              <button
                                onClick={() => updateAttendance(item.id, 'Present')}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm"
                              >
                                Present
                              </button>
                              <button
                                onClick={() => updateAttendance(item.id, 'Absent')}
                                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm"
                              >
                                Absent
                              </button>
                            </div>
                          </div>

                          <div>
                            <p className="text-sm text-slate-500 mb-2">
                              Program Completion
                            </p>
                            <span className={`inline-block px-4 py-2 rounded-lg font-semibold ${statusStyle(item.is_completed ? 'Completed' : 'Pending')}`}>
                              {item.is_completed ? 'Completed' : `${item.progress}%`}
                            </span>
                            {!item.is_completed && (
                              <button
                                onClick={() => updateCompletion(item.id)}
                                disabled={item.attendance_status !== 'Present'}
                                className="block mt-3 bg-blue-950 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm"
                              >
                                Mark as Completed
                              </button>
                            )}
                          </div>

                          <div>
                            <p className="text-sm text-slate-500 mb-2">
                              Certificate Status
                            </p>
                            <span className={`inline-block px-4 py-2 rounded-lg font-semibold ${statusStyle(item.is_completed ? 'Completed' : 'Pending')}`}>
                              {item.is_completed ? 'Eligible' : 'Not Eligible'}
                            </span>
                            {item.certificate_reference && (
                              <p className="text-xs text-slate-500 mt-3">
                                Certificate: {item.certificate_reference}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default TPODashboard
