
import { useEffect, useState } from 'react'
import { API_BASE_URL } from '../config/apiBase'

export type Opportunity = {
  id: number
  title: string
  company: string
  location: string
  type: string
  description: string
  deadline: string
}

type Props = {
  opportunities: Opportunity[]
  registered: number[]
  setRegistered: React.Dispatch<React.SetStateAction<number[]>>
  applicationStatuses: ApplicationStatus
  participationStatuses: ParticipationStatus
}

type Registration = {
  id: number
  student_id: number
  opportunity_type: string
  opportunity_id: number
  status: 'Pending' | 'Approved' | 'Rejected'
  attendance_status: 'Not Marked' | 'Present' | 'Absent'
  progress: number
  is_completed: boolean
  certificate_reference?: string | null
}

type ApplicationStatus = Record<number, Registration['status']>
type ParticipationStatus = Record<number, LocalParticipation>

const API = API_BASE_URL
const STUDENT_ID = 102

type LocalParticipation = {
  attendance: 'Not Marked' | 'Present' | 'Absent'
  completion: 'In Progress' | 'Completed'
}

function OpportunityParticipation({
  opportunities,
  registered,
  setRegistered,
  applicationStatuses,
  participationStatuses,
}: Props) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [activeTab, setActiveTab] = useState('Available Opportunities')
  const [backendStatuses, setBackendStatuses] =
    useState<ApplicationStatus>({})
  const [backendParticipation, setBackendParticipation] =
    useState<Record<number, LocalParticipation>>({})
  const [loading, setLoading] = useState(true)
  const [registeringId, setRegisteringId] = useState<number | null>(null)

  // Load registrations from PostgreSQL
  const loadMyParticipations = async () => {
    try {
      const response = await fetch(
        `${API}/api/students/me/participations?student_id=${STUDENT_ID}`
      )

      if (!response.ok) {
        throw new Error('Unable to load your registrations')
      }

      const data: Registration[] = await response.json()

      setRegistered(
        Array.from(new Set(data.map(item => item.opportunity_id)))
      )

      const statuses: ApplicationStatus = {}
      const participation: Record<number, LocalParticipation> = {}

      data.forEach(item => {
        statuses[item.opportunity_id] = item.status

        participation[item.opportunity_id] = {
          attendance: item.attendance_status,
          completion: item.is_completed ? 'Completed' : 'In Progress',
        }
      })

      setBackendStatuses(statuses)
      setBackendParticipation(participation)
    } catch (error) {
      console.error('Error loading registrations:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMyParticipations()
  }, [])

  const getStatus = (id: number) =>
    backendStatuses[id] || applicationStatuses[id] || 'Pending'

  const getParticipation = (id: number) =>
    backendParticipation[id] || participationStatuses[id] || {
      attendance: 'Not Marked' as const,
      completion: 'In Progress' as const,
    }

  const registeredOpportunities = opportunities.filter(opportunity =>
    registered.includes(opportunity.id)
  )

  const filteredOpportunities = opportunities.filter(opportunity => {
    const matchesSearch =
      opportunity.title.toLowerCase().includes(search.toLowerCase()) ||
      opportunity.company.toLowerCase().includes(search.toLowerCase())

    const matchesFilter =
      filter === 'All' ||
      opportunity.type.toLowerCase() === filter.toLowerCase()

    return matchesSearch && matchesFilter
  })

  // Register student in PostgreSQL
  const handleRegister = async (id: number) => {
    const opportunity = opportunities.find(item => item.id === id)

    if (!opportunity || registered.includes(id)) return

    setRegisteringId(id)

    try {
      const response = await fetch(
        `${API}/api/opportunities/${opportunity.type}/${id}/register?student_id=${STUDENT_ID}`,
        {
          method: 'POST',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Registration failed')
      }

      await loadMyParticipations()

      alert('Registration successful!')
    } catch (error) {
      alert(
        error instanceof Error ? error.message : 'Registration failed'
      )
    } finally {
      setRegisteringId(null)
    }
  }

  const getCategoryOpportunities = (category: string) =>
    registeredOpportunities.filter(opportunity =>
      opportunity.type.toLowerCase().includes(category.toLowerCase())
    )

  const completedPrograms = registeredOpportunities.filter(
    opportunity =>
      getParticipation(opportunity.id).completion === 'Completed'
  )

  const upcomingOpportunities = registeredOpportunities.filter(
    opportunity =>
      getParticipation(opportunity.id).completion !== 'Completed'
  )

  const pendingCount = registeredOpportunities.filter(
    item => getStatus(item.id) === 'Pending'
  ).length

  const statusStyle = (status: string) => {
    if (
      status === 'Approved' ||
      status === 'Present' ||
      status === 'Completed' ||
      status === 'Eligible'
    ) {
      return 'bg-green-100 text-green-700'
    }

    if (status === 'Rejected' || status === 'Absent') {
      return 'bg-red-100 text-red-700'
    }

    return 'bg-orange-100 text-orange-700'
  }

  const tabs = [
    'Available Opportunities',
    'My Registered Opportunities',
    'Internship Applications',
    'Training Enrollments',
    'Project Participation',
    'Upcoming Events',
    'Completed Programs',
  ]

  const renderTrackingCards = (items: Opportunity[]) => {
    if (items.length === 0) {
      return (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-slate-600 font-medium">
            No records available in this section.
          </p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {items.map(opportunity => {
          const status = getStatus(opportunity.id)
          const participation = getParticipation(opportunity.id)

          const certificateStatus =
            participation.completion === 'Completed'
              ? 'Eligible'
              : 'Not Eligible'

          return (
            <div
              key={opportunity.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"
            >
              <div className="flex flex-col md:flex-row justify-between gap-5">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    {opportunity.title}
                  </h3>

                  <p className="text-blue-700 font-medium mt-2">
                    {opportunity.company}
                  </p>

                  <div className="text-sm text-slate-500 mt-3 space-y-2">
                    <p>📍 Location: {opportunity.location}</p>
                    <p>📅 Application Deadline: {opportunity.deadline}</p>
                    <p>📌 Type: {opportunity.type}</p>
                    <p>🆔 Opportunity ID: {opportunity.id}</p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 md:min-w-56">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">
                      Application Status
                    </p>
                    <span
                      className={`block px-4 py-2 rounded-xl text-center font-semibold ${statusStyle(status)}`}
                    >
                      {status}
                    </span>
                  </div>

                  {status === 'Pending' && (
                    <p className="text-xs text-slate-500">
                      Your registration is waiting for provider review.
                    </p>
                  )}

                  {status === 'Rejected' && (
                    <span className="text-center text-sm text-red-600">
                      Application not approved.
                    </span>
                  )}
                </div>
              </div>

              {status === 'Approved' && (
                <div className="mt-6 border-t border-slate-200 pt-5">
                  <h4 className="font-bold text-slate-800 mb-4">
                    Participation Details
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-sm text-slate-500 mb-2">
                        Attendance
                      </p>
                      <span
                        className={`inline-block px-3 py-2 rounded-lg text-sm font-semibold ${statusStyle(participation.attendance)}`}
                      >
                        {participation.attendance}
                      </span>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-sm text-slate-500 mb-2">
                        Program Completion
                      </p>
                      <span
                        className={`inline-block px-3 py-2 rounded-lg text-sm font-semibold ${statusStyle(participation.completion)}`}
                      >
                        {participation.completion}
                      </span>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-sm text-slate-500 mb-2">
                        Certificate Status
                      </p>
                      <span
                        className={`inline-block px-3 py-2 rounded-lg text-sm font-semibold ${statusStyle(certificateStatus)}`}
                      >
                        {certificateStatus}
                      </span>
                    </div>
                  </div>

                  {participation.completion === 'Completed' && (
                    <p className="text-green-700 text-sm font-medium mt-4">
                      🎓 Congratulations! You have completed this program and are eligible for a certificate.
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-white px-6 md:px-10 py-7 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
          <div>
            <p className="text-blue-600 font-semibold text-sm mb-2">
              STUDENT PORTAL
            </p>

            <h1 className="text-3xl font-bold text-slate-800">
              Opportunity Registration & Participation
            </h1>

            <p className="text-slate-500 mt-2">
              Explore opportunities and manage your participation.
            </p>
          </div>

          <div className="bg-blue-50 rounded-xl px-5 py-3">
            <p className="text-sm text-blue-700 font-medium">
              Academic Year
            </p>
            <p className="text-lg font-bold text-blue-950">
              2026 - 2027
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6 md:p-10">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
          {[
            {
              label: 'Available Opportunities',
              value: opportunities.length,
              icon: '💼',
              color: 'text-blue-700',
            },
            {
              label: 'My Registrations',
              value: registered.length,
              icon: '✅',
              color: 'text-green-600',
            },
            {
              label: 'Pending Applications',
              value: pendingCount,
              icon: '⏳',
              color: 'text-orange-500',
            },
            {
              label: 'Completed Programs',
              value: completedPrograms.length,
              icon: '🎓',
              color: 'text-purple-600',
            },
          ].map(card => (
            <div
              key={card.label}
              className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6"
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-slate-500 font-medium text-sm">
                    {card.label}
                  </p>
                  <h2 className={`text-3xl font-bold mt-3 ${card.color}`}>
                    {card.value}
                  </h2>
                </div>
                <div className="bg-slate-100 rounded-xl p-4 text-2xl">
                  {card.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 rounded-xl text-sm font-semibold transition ${
                activeTab === tab
                  ? 'bg-blue-950 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-blue-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Available Opportunities */}
        {activeTab === 'Available Opportunities' && (
          <>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">
                  Available Opportunities
                </h2>
                <p className="text-slate-500 mt-2">
                  Find internships, jobs and workshops.
                </p>
              </div>

              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="🔍 Search opportunities..."
                className="border border-slate-300 rounded-xl px-5 py-3 w-full md:w-80 bg-white outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap gap-3 mb-8">
              {['All', 'Internship', 'Job', 'Workshop'].map(item => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`px-6 py-2.5 rounded-xl font-medium transition ${
                    filter === item
                      ? 'bg-blue-950 text-white shadow-md'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-blue-50'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredOpportunities.map(opportunity => {
                const isRegistered = registered.includes(opportunity.id)

                return (
                  <div
                    key={opportunity.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 hover:shadow-lg transition"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <h3 className="text-xl font-bold text-slate-800">
                          {opportunity.title}
                        </h3>
                        <p className="text-blue-700 font-semibold mt-2">
                          {opportunity.company}
                        </p>
                      </div>

                      <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-3 py-2 rounded-full">
                        {opportunity.type}
                      </span>
                    </div>

                    <p className="text-slate-600 mt-5 leading-relaxed">
                      {opportunity.description}
                    </p>

                    <div className="mt-5 space-y-3 text-sm text-slate-500">
                      <p>📍 Location: {opportunity.location}</p>
                      <p>📅 Deadline: {opportunity.deadline}</p>
                    </div>

                    <button
                      onClick={() => handleRegister(opportunity.id)}
                      disabled={isRegistered || registeringId === opportunity.id}
                      className={`w-full mt-6 py-3 rounded-xl font-semibold text-white transition ${
                        isRegistered
                          ? 'bg-green-600 cursor-not-allowed'
                          : registeringId === opportunity.id
                            ? 'bg-slate-400 cursor-wait'
                            : 'bg-blue-950 hover:bg-blue-800'
                      }`}
                    >
                      {isRegistered
                        ? '✓ Registered Successfully'
                        : registeringId === opportunity.id
                          ? 'Registering...'
                          : 'Register Now'}
                    </button>
                  </div>
                )
              })}
            </div>

            {filteredOpportunities.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <p className="text-4xl mb-3">🔍</p>
                <p className="text-slate-600 font-medium">
                  No opportunities found.
                </p>
              </div>
            )}
          </>
        )}

        {/* Registered Opportunities */}
        {activeTab === 'My Registered Opportunities' &&
          (loading ? <p>Loading registrations...</p> : renderTrackingCards(registeredOpportunities))}

        {/* Internship Applications */}
        {activeTab === 'Internship Applications' &&
          renderTrackingCards(getCategoryOpportunities('internship'))}

        {/* Training Enrollments */}
        {activeTab === 'Training Enrollments' &&
          renderTrackingCards(getCategoryOpportunities('training'))}

        {/* Project Participation */}
        {activeTab === 'Project Participation' &&
          renderTrackingCards(getCategoryOpportunities('project'))}

        {/* Upcoming Events */}
        {activeTab === 'Upcoming Events' && (
          <>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">
              Upcoming Events
            </h2>
            <p className="text-slate-500 mb-6">
              View your registered opportunities and their deadlines.
            </p>
            {renderTrackingCards(upcomingOpportunities)}
          </>
        )}

        {/* Completed Programs */}
        {activeTab === 'Completed Programs' && (
          <>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">
              Completed Programs
            </h2>
            <p className="text-slate-500 mb-6">
              View your completed programs and certificate status.
            </p>
            {renderTrackingCards(completedPrograms)}
          </>
        )}
      </div>
    </div>
  )
}

export default OpportunityParticipation
