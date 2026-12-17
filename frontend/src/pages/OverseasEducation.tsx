

import { useEffect, useState } from 'react'
import { API_BASE_URL } from '../config/apiBase'

const API_BASE = `${API_BASE_URL}/api/overseas-education`
const STUDENT_ID = 102
const PROVIDER_ID = 1

type Opportunity = {
  id: number
  title: string
  university: string
  country: string
  course: string
  level: string
  duration: string
  cost: string
  scholarship: string
  eligibility: string
  language: string
  deadline: string
  type: string
  description: string
  website: string
  status: string
}

type Enquiry = {
  id: number
  name: string
  email: string
  phone: string
  message: string
  opportunity: string
  status: string
  provider_response: string | null
}

type StudentEnquiry = {
  id: number
  opportunity_id: number
  student_id: number
  student_name: string
  student_email: string
  phone: string | null
  message: string
  status: string
  provider_response: string | null
  created_at: string
}

type CounsellingRequest = {
  id: number
  name: string
  email: string
  country: string
  date: string
  message: string
  status: string
  counsellor_notes: string | null
}

function getErrorMessage(data: any, fallback: string): string {
  if (typeof data?.detail === 'string') return data.detail

  if (Array.isArray(data?.detail)) {
    return data.detail
      .map((item: any) => item.msg || 'Invalid input')
      .join(', ')
  }

  return fallback
}

function OverseasEducation() {
  const [activeView, setActiveView] = useState('student')

  const [selectedOpportunity, setSelectedOpportunity] =
    useState<Opportunity | null>(null)

  const [search, setSearch] = useState('')
  const [countryFilter, setCountryFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')

  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [opportunityLoading, setOpportunityLoading] = useState(false)
  const [opportunityError, setOpportunityError] = useState('')
  const [opportunitySubmitting, setOpportunitySubmitting] = useState(false)

  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [myEnquiries, setMyEnquiries] = useState<StudentEnquiry[]>([])
  const [enquiryLoading, setEnquiryLoading] = useState(false)
  const [enquiryError, setEnquiryError] = useState('')
  const [enquirySubmitting, setEnquirySubmitting] = useState(false)

  const [counsellingRequests, setCounsellingRequests] =
    useState<CounsellingRequest[]>([])
  const [counsellingSubmitting, setCounsellingSubmitting] = useState(false)

  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({})
  const [counsellingNoteDrafts, setCounsellingNoteDrafts] =
    useState<Record<number, string>>({})
  const [counsellingStatusDrafts, setCounsellingStatusDrafts] =
    useState<Record<number, string>>({})
  const [savingEnquiryId, setSavingEnquiryId] = useState<number | null>(null)
  const [savingCounsellingId, setSavingCounsellingId] =
    useState<number | null>(null)

  const [enquiryName, setEnquiryName] = useState('')
  const [enquiryEmail, setEnquiryEmail] = useState('')
  const [enquiryPhone, setEnquiryPhone] = useState('')
  const [enquiryMessage, setEnquiryMessage] = useState('')

  const [counsellingName, setCounsellingName] = useState('')
  const [counsellingEmail, setCounsellingEmail] = useState('')
  const [counsellingCountry, setCounsellingCountry] =
    useState('United Kingdom')
  const [counsellingDate, setCounsellingDate] = useState('')
  const [counsellingMessage, setCounsellingMessage] = useState('')

  const [newTitle, setNewTitle] = useState('')
  const [newUniversity, setNewUniversity] = useState('')
  const [newCountry, setNewCountry] = useState('United Kingdom')
  const [newCourse, setNewCourse] = useState('')
  const [newLevel, setNewLevel] = useState('Postgraduate')
  const [newDuration, setNewDuration] = useState('')
  const [newCost, setNewCost] = useState('')
  const [newScholarship, setNewScholarship] = useState('')
  const [newEligibility, setNewEligibility] = useState('')
  const [newLanguage, setNewLanguage] = useState('')
  const [newDeadline, setNewDeadline] = useState('')
  const [newType, setNewType] = useState('Admission')
  const [newDescription, setNewDescription] = useState('')
  const [newWebsite, setNewWebsite] = useState('')

  const countries = [
    'All',
    ...Array.from(new Set(opportunities.map((item) => item.country))),
  ]

  const courseOptions = Array.from(
    new Set(opportunities.map((item) => item.course))
  )

  const publishedOpportunities = opportunities.filter(
    (item) => item.status === 'Published'
  )

  const filteredOpportunities = publishedOpportunities.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.university.toLowerCase().includes(search.toLowerCase()) ||
      item.course.toLowerCase().includes(search.toLowerCase())

    const matchesCountry =
      countryFilter === 'All' || item.country === countryFilter

    const matchesCourse =
      courseFilter === 'All' || item.course === courseFilter

    return matchesSearch && matchesCountry && matchesCourse
  })

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

  const cardClass =
    'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'

  // Load opportunities from backend.
  async function loadOpportunities() {
    setOpportunityLoading(true)
    setOpportunityError('')

    try {
      const response = await fetch(
        `${API_BASE}/opportunities?include_unpublished=false`
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to load opportunities.')
        )
      }

      const formattedOpportunities: Opportunity[] = data.map(
        (item: any) => ({
          id: item.id,
          title: item.title || '',
          university: item.university || '',
          country: item.country || '',
          course: item.course || '',
          level: item.level || '',
          duration: item.duration || 'Not specified',
          cost: item.cost_display || 'Not specified',
          scholarship: item.scholarship_details || 'Not specified',
          eligibility: item.eligibility || 'Not specified',
          language: item.language_requirements || 'Not specified',
          deadline: item.application_deadline
            ? new Date(
                `${item.application_deadline}T00:00:00`
              ).toLocaleDateString()
            : 'Not specified',
          type: item.opportunity_type || 'Admission',
          description: item.description || '',
          website: item.official_application_url || '',
          status: item.is_published ? 'Published' : 'Closed',
        })
      )

      setOpportunities(formattedOpportunities)

      setSelectedOpportunity((current) => {
        if (!current) return null

        return (
          formattedOpportunities.find(
            (item) => item.id === current.id
          ) || null
        )
      })
    } catch (error) {
      setOpportunityError(
        error instanceof Error
          ? error.message
          : 'Something went wrong while loading opportunities.'
      )
    } finally {
      setOpportunityLoading(false)
    }
  }

  // Load student enquiries.
  async function loadMyEnquiries() {
    setEnquiryLoading(true)
    setEnquiryError('')

    try {
      const response = await fetch(
        `${API_BASE}/enquiries?student_id=${STUDENT_ID}`
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to load your enquiries.')
        )
      }

      setMyEnquiries(data)
    } catch (error) {
      setEnquiryError(
        error instanceof Error
          ? error.message
          : 'Something went wrong while loading enquiries.'
      )
    } finally {
      setEnquiryLoading(false)
    }
  }

  // Load provider enquiries.
  async function loadProviderEnquiries() {
    try {
      const response = await fetch(
        `${API_BASE}/enquiries?provider_id=${PROVIDER_ID}`
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to load provider enquiries.')
        )
      }

      const formattedEnquiries: Enquiry[] = data.map(
        (item: StudentEnquiry) => {
          const opportunity = opportunities.find(
            (op) => op.id === item.opportunity_id
          )

          return {
            id: item.id,
            name: item.student_name,
            email: item.student_email,
            phone: item.phone || '',
            message: item.message,
            opportunity: opportunity
              ? opportunity.title
              : `Opportunity #${item.opportunity_id}`,
            status: item.status || 'Pending',
            provider_response: item.provider_response || null,
          }
        }
      )

      setEnquiries(formattedEnquiries)

      setReplyDrafts((current) => {
        const updated = { ...current }

        formattedEnquiries.forEach((item) => {
          if (updated[item.id] === undefined) {
            updated[item.id] = item.provider_response || ''
          }
        })

        return updated
      })
    } catch (error) {
      console.error('Provider enquiry loading error:', error)
    }
  }

  // Load counselling requests.
  async function loadCounsellingRequests() {
    try {
      const response = await fetch(`${API_BASE}/counselling-requests`)
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to load counselling requests.')
        )
      }

      const formattedRequests: CounsellingRequest[] = data.map(
        (item: any) => ({
          id: item.id,
          name: item.student_name || '',
          email: item.student_email || '',
          country: item.country || 'Not specified',
          date: item.preferred_date || 'Not specified',
          message: item.message || '',
          status: item.status || 'Pending',
          counsellor_notes: item.counsellor_notes || null,
        })
      )

      setCounsellingRequests(formattedRequests)

      setCounsellingNoteDrafts((current) => {
        const updated = { ...current }

        formattedRequests.forEach((item) => {
          if (updated[item.id] === undefined) {
            updated[item.id] = item.counsellor_notes || ''
          }
        })

        return updated
      })

      setCounsellingStatusDrafts((current) => {
        const updated = { ...current }

        formattedRequests.forEach((item) => {
          if (updated[item.id] === undefined) {
            updated[item.id] = item.status
          }
        })

        return updated
      })
    } catch (error) {
      console.error('Counselling request loading error:', error)
    }
  }

  useEffect(() => {
    loadOpportunities()
    loadMyEnquiries()
  }, [])

  useEffect(() => {
    if (activeView === 'student') {
      loadMyEnquiries()
    } else {
      loadProviderEnquiries()
      loadCounsellingRequests()
    }
  }, [activeView, opportunities.length])

  // Save provider reply.
  async function saveEnquiryReply(enquiryId: number) {
    const reply = (replyDrafts[enquiryId] || '').trim()

    if (!reply) {
      alert('Please enter a reply before saving.')
      return
    }

    setSavingEnquiryId(enquiryId)

    try {
      const response = await fetch(
        `${API_BASE}/enquiries/${enquiryId}/reply?provider_id=${PROVIDER_ID}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            provider_response: reply,
            status: 'Responded',
          }),
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to save provider reply.')
        )
      }

      alert('Provider reply saved successfully!')
      await loadProviderEnquiries()
      await loadMyEnquiries()
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Something went wrong while saving the reply.'
      )
    } finally {
      setSavingEnquiryId(null)
    }
  }

  // Save counselling notes and status.
  async function saveCounsellingUpdate(requestId: number) {
    const notes = (counsellingNoteDrafts[requestId] || '').trim()
    const status = counsellingStatusDrafts[requestId] || 'Pending'

    setSavingCounsellingId(requestId)

    try {
      const response = await fetch(
        `${API_BASE}/counselling-requests/${requestId}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            counsellor_notes: notes,
            status,
          }),
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to save counselling update.')
        )
      }

      alert('Counselling update saved successfully!')
      await loadCounsellingRequests()
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Something went wrong while saving the counselling update.'
      )
    } finally {
      setSavingCounsellingId(null)
    }
  }

  // Submit enquiry.
  async function submitEnquiry() {
    if (
      !selectedOpportunity ||
      !enquiryName.trim() ||
      !enquiryEmail.trim() ||
      !enquiryMessage.trim()
    ) {
      alert('Please fill in all required enquiry fields.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiryEmail.trim())) {
      alert('Please enter a valid email address.')
      return
    }

    setEnquirySubmitting(true)

    try {
      const response = await fetch(`${API_BASE}/enquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          opportunity_id: selectedOpportunity.id,
          student_id: STUDENT_ID,
          student_name: enquiryName.trim(),
          student_email: enquiryEmail.trim(),
          phone: enquiryPhone.trim() || null,
          message: enquiryMessage.trim(),
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to submit your enquiry.')
        )
      }

      alert('Enquiry submitted successfully!')

      setEnquiryName('')
      setEnquiryEmail('')
      setEnquiryPhone('')
      setEnquiryMessage('')

      await loadMyEnquiries()

      if (activeView === 'provider') {
        await loadProviderEnquiries()
      }
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Something went wrong while submitting your enquiry.'
      )
    } finally {
      setEnquirySubmitting(false)
    }
  }

  // Submit counselling request.
  async function submitCounselling() {
    if (
      !counsellingName.trim() ||
      !counsellingEmail.trim() ||
      !counsellingDate
    ) {
      alert('Please fill in your name, email and preferred date.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(counsellingEmail.trim())) {
      alert('Please enter a valid email address.')
      return
    }

    setCounsellingSubmitting(true)

    try {
      const response = await fetch(`${API_BASE}/counselling-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          student_id: STUDENT_ID,
          student_name: counsellingName.trim(),
          student_email: counsellingEmail.trim(),
          country: counsellingCountry || null,
          preferred_date: counsellingDate || null,
          message: counsellingMessage.trim() || null,
          counselling_topic: 'Overseas Education Counselling',
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to submit counselling request.')
        )
      }

      alert('Counselling request submitted successfully!')

      setCounsellingName('')
      setCounsellingEmail('')
      setCounsellingDate('')
      setCounsellingMessage('')

      await loadCounsellingRequests()
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Something went wrong while submitting your counselling request.'
      )
    } finally {
      setCounsellingSubmitting(false)
    }
  }

  // Add opportunity.
  async function addOpportunity() {
    if (
      !newTitle.trim() ||
      !newUniversity.trim() ||
      !newCourse.trim() ||
      !newWebsite.trim()
    ) {
      alert('Please fill in the title, university, course and official website.')
      return
    }

    if (!/^https?:\/\/.+/i.test(newWebsite.trim())) {
      alert('Please enter a valid website starting with http:// or https://')
      return
    }

    setOpportunitySubmitting(true)

    try {
      const response = await fetch(`${API_BASE}/opportunities`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          title: newTitle.trim(),
          university: newUniversity.trim(),
          country: newCountry,
          course: newCourse.trim() || null,
          level: newLevel,
          duration: newDuration.trim() || null,
          cost_display: newCost.trim() || null,
          scholarship_details: newScholarship.trim() || null,
          eligibility: newEligibility.trim() || null,
          language_requirements: newLanguage.trim() || null,
          application_deadline: newDeadline || null,
          opportunity_type: newType,
          description: newDescription.trim() || null,
          official_application_url: newWebsite.trim(),
          provider_id: PROVIDER_ID,
          is_published: true,
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to add the opportunity.')
        )
      }

      alert('Opportunity added successfully!')

      setNewTitle('')
      setNewUniversity('')
      setNewCourse('')
      setNewDuration('')
      setNewCost('')
      setNewScholarship('')
      setNewEligibility('')
      setNewLanguage('')
      setNewDeadline('')
      setNewDescription('')
      setNewWebsite('')

      await loadOpportunities()
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Something went wrong while adding the opportunity.'
      )
    } finally {
      setOpportunitySubmitting(false)
    }
  }

  // Delete opportunity.
  async function deleteOpportunity(id: number) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this opportunity?'
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `${API_BASE}/opportunities/${id}?provider_id=${PROVIDER_ID}`,
        {
          method: 'DELETE',
          headers: {
            Accept: 'application/json',
          },
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, 'Unable to delete the opportunity.')
        )
      }

      if (selectedOpportunity?.id === id) {
        setSelectedOpportunity(null)
      }

      alert('Opportunity deleted successfully!')
      await loadOpportunities()
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Something went wrong while deleting the opportunity.'
      )
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-7 rounded-2xl bg-gradient-to-r from-blue-950 via-blue-800 to-indigo-700 p-6 text-white shadow-lg md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium text-blue-200">
              GLOBAL EDUCATION PORTAL
            </p>
            <h1 className="text-2xl font-bold md:text-3xl">
              Overseas Education
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-blue-100">
              Explore international universities, scholarships, internships and global opportunities.
            </p>
          </div>

          <div className="rounded-xl bg-white/10 px-5 py-4 text-center">
            <p className="text-sm text-blue-100">Academic Year</p>
            <p className="text-xl font-bold">2026-2027</p>
          </div>
        </div>
      </div>

      {/* View Buttons */}
      <div className="mb-7 flex flex-wrap gap-3">
        <button
          onClick={() => {
            setActiveView('student')
            setSelectedOpportunity(null)
          }}
          className={`rounded-xl px-6 py-3 text-sm font-semibold transition ${
            activeView === 'student'
              ? 'bg-blue-700 text-white shadow-md'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          🎓 Student View
        </button>

        <button
          onClick={() => {
            setActiveView('provider')
            setSelectedOpportunity(null)
          }}
          className={`rounded-xl px-6 py-3 text-sm font-semibold transition ${
            activeView === 'provider'
              ? 'bg-blue-700 text-white shadow-md'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          🛠️ Provider View
        </button>
      </div>

      {activeView === 'student' ? (
        <div className="space-y-7">
          {/* Student Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <p className="text-sm font-medium text-blue-700">
                Available Opportunities
              </p>
              <h2 className="mt-2 text-3xl font-bold text-blue-950">
                {filteredOpportunities.length}
              </h2>
              <p className="mt-1 text-xs text-blue-600">
                Matching your filters
              </p>
            </div>

            <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
              <p className="text-sm font-medium text-green-700">
                Scholarships
              </p>
              <h2 className="mt-2 text-3xl font-bold text-green-950">
                {
                  publishedOpportunities.filter(
                    (item) => item.type === 'Scholarship'
                  ).length
                }
              </h2>
              <p className="mt-1 text-xs text-green-600">
                Published scholarships
              </p>
            </div>

            <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
              <p className="text-sm font-medium text-purple-700">
                Countries
              </p>
              <h2 className="mt-2 text-3xl font-bold text-purple-950">
                {
                  new Set(
                    publishedOpportunities.map((item) => item.country)
                  ).size
                }
              </h2>
              <p className="mt-1 text-xs text-purple-600">
                Study destinations
              </p>
            </div>
          </div>

          {/* Search and Filters */}
          <section className={cardClass}>
            <h2 className="text-xl font-bold text-slate-800">
              Find Global Opportunities
            </h2>
            <p className="mb-5 mt-1 text-sm text-slate-500">
              Search for universities and programs around the world.
            </p>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Search
                </label>
                <input
                  className={inputClass}
                  placeholder="University, program or course"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Country
                </label>
                <select
                  className={inputClass}
                  value={countryFilter}
                  onChange={(event) => setCountryFilter(event.target.value)}
                >
                  {countries.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Course
                </label>
                <select
                  className={inputClass}
                  value={courseFilter}
                  onChange={(event) => setCourseFilter(event.target.value)}
                >
                  <option value="All">All Courses</option>
                  {courseOptions.map((course) => (
                    <option key={course} value={course}>
                      {course}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Opportunity Loading and Error Messages */}
          {opportunityLoading && (
            <div className={cardClass}>
              <p className="text-sm text-blue-700">
                Loading opportunities from the database...
              </p>
            </div>
          )}

          {opportunityError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-700">{opportunityError}</p>
              <button
                onClick={loadOpportunities}
                className="mt-2 text-sm font-semibold text-red-800 underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Opportunity Details */}
          {selectedOpportunity ? (
            <section className={cardClass}>
              <button
                onClick={() => setSelectedOpportunity(null)}
                className="mb-5 text-sm font-semibold text-blue-700 hover:text-blue-900"
              >
                ← Back to Opportunities
              </button>

              <div className="mb-5">
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                  {selectedOpportunity.type}
                </span>

                <h2 className="mt-4 text-2xl font-bold text-slate-900">
                  {selectedOpportunity.title}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  {selectedOpportunity.university} · {selectedOpportunity.country}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['Course', selectedOpportunity.course],
                  ['Study Level', selectedOpportunity.level],
                  ['Program Type', selectedOpportunity.type],
                  ['Duration', selectedOpportunity.duration],
                  ['Estimated Cost', selectedOpportunity.cost],
                  ['Scholarship', selectedOpportunity.scholarship],
                  ['Eligibility', selectedOpportunity.eligibility],
                  ['Language Requirement', selectedOpportunity.language],
                  ['Application Deadline', selectedOpportunity.deadline],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {label}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl bg-blue-50 p-4">
                <p className="font-semibold text-slate-800">
                  About this opportunity
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {selectedOpportunity.description}
                </p>
              </div>

              <a
                href={selectedOpportunity.website}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-block rounded-xl bg-blue-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-900"
              >
                Visit Official Website ↗
              </a>

              {/* Enquiry Form */}
              <div className="mt-8 border-t border-slate-200 pt-6">
                <h3 className="text-xl font-bold text-slate-800">
                  Submit an Enquiry
                </h3>
                <p className="mb-4 mt-1 text-sm text-slate-500">
                  Have questions about this opportunity? Send an enquiry.
                </p>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <input
                    className={inputClass}
                    placeholder="Your Name"
                    value={enquiryName}
                    onChange={(event) => setEnquiryName(event.target.value)}
                  />

                  <input
                    className={inputClass}
                    type="email"
                    placeholder="Email Address"
                    value={enquiryEmail}
                    onChange={(event) => setEnquiryEmail(event.target.value)}
                  />

                  <input
                    className={inputClass}
                    placeholder="Phone Number (Optional)"
                    value={enquiryPhone}
                    onChange={(event) => setEnquiryPhone(event.target.value)}
                  />

                  <textarea
                    className={inputClass}
                    rows={3}
                    placeholder="Your Question or Message"
                    value={enquiryMessage}
                    onChange={(event) => setEnquiryMessage(event.target.value)}
                  />
                </div>

                <button
                  onClick={submitEnquiry}
                  disabled={enquirySubmitting}
                  className="mt-4 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {enquirySubmitting ? 'Submitting...' : 'Submit Enquiry →'}
                </button>
              </div>
            </section>
          ) : (
            <section>
              <div className="mb-4">
                <h2 className="text-xl font-bold text-slate-800">
                  Explore Opportunities
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Discover programs that match your goals.
                </p>
              </div>

              {opportunityLoading ? null : filteredOpportunities.length === 0 ? (
                <div className={`${cardClass} py-10 text-center`}>
                  <p className="text-3xl">🌍</p>
                  <p className="mt-3 font-semibold text-slate-700">
                    No opportunities found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Try changing your search or filters.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {filteredOpportunities.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                          {item.type}
                        </span>
                        <span className="text-sm font-medium text-slate-500">
                          🌍 {item.country}
                        </span>
                      </div>

                      <h3 className="mt-4 text-xl font-bold text-slate-800">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-sm text-blue-700">
                        {item.university}
                      </p>

                      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
                        <p className="text-slate-600">
                          <strong className="text-slate-800">Course:</strong>{' '}
                          {item.course}
                        </p>
                        <p className="text-slate-600">
                          <strong className="text-slate-800">Level:</strong>{' '}
                          {item.level}
                        </p>
                        <p className="text-slate-600">
                          <strong className="text-slate-800">Duration:</strong>{' '}
                          {item.duration}
                        </p>
                        <p className="text-slate-600">
                          <strong className="text-slate-800">Deadline:</strong>{' '}
                          {item.deadline}
                        </p>
                        <p className="text-slate-600">
                          <strong className="text-slate-800">Cost:</strong>{' '}
                          {item.cost}
                        </p>
                      </div>

                      <button
                        onClick={() => setSelectedOpportunity(item)}
                        className="mt-5 w-full rounded-xl bg-blue-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-900"
                      >
                        View Details →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Counselling Form */}
          <section className={cardClass}>
            <div className="mb-5">
              <p className="text-2xl">🎓</p>
              <h2 className="mt-2 text-xl font-bold text-slate-800">
                Request Overseas Counselling
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Request guidance for your international education plans.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Your Name
                </label>
                <input
                  className={inputClass}
                  placeholder="Enter your name"
                  value={counsellingName}
                  onChange={(event) => setCounsellingName(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  className={inputClass}
                  type="email"
                  placeholder="Enter your email"
                  value={counsellingEmail}
                  onChange={(event) => setCounsellingEmail(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Preferred Country
                </label>
                <select
                  className={inputClass}
                  value={counsellingCountry}
                  onChange={(event) => setCounsellingCountry(event.target.value)}
                >
                  {countries
                    .filter((country) => country !== 'All')
                    .map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Preferred Counselling Date
                </label>
                <input
                  className={inputClass}
                  type="date"
                  value={counsellingDate}
                  onChange={(event) => setCounsellingDate(event.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Study Plans (Optional)
                </label>
                <textarea
                  className={inputClass}
                  rows={3}
                  placeholder="Tell us about your study plans..."
                  value={counsellingMessage}
                  onChange={(event) => setCounsellingMessage(event.target.value)}
                />
              </div>
            </div>

            <button
              onClick={submitCounselling}
              disabled={counsellingSubmitting}
              className="mt-5 rounded-xl bg-green-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {counsellingSubmitting ? 'Submitting...' : 'Request Counselling →'}
            </button>
          </section>

          {/* My Enquiries */}
          <section className={cardClass}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  My Enquiries
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  View your submitted enquiries and provider responses.
                </p>
              </div>

              <button
                onClick={loadMyEnquiries}
                disabled={enquiryLoading}
                className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {enquiryLoading ? 'Refreshing...' : '↻ Refresh'}
              </button>
            </div>

            {enquiryLoading ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                Loading your enquiries...
              </p>
            ) : enquiryError ? (
              <div className="rounded-xl bg-red-50 p-4">
                <p className="text-sm text-red-700">{enquiryError}</p>
                <button
                  onClick={loadMyEnquiries}
                  className="mt-3 text-sm font-semibold text-red-800 underline"
                >
                  Try again
                </button>
              </div>
            ) : myEnquiries.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                You haven't submitted any enquiries yet.
              </p>
            ) : (
              <div className="space-y-4">
                {myEnquiries.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-bold text-slate-800">
                        Enquiry #{item.id}
                      </h3>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.status.toLowerCase() === 'responded'
                            ? 'bg-green-100 text-green-800'
                            : item.status.toLowerCase() === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 text-sm text-slate-600">
                      <p>
                        <strong className="text-slate-800">Opportunity ID:</strong>{' '}
                        {item.opportunity_id}
                      </p>
                      <p>
                        <strong className="text-slate-800">Name:</strong>{' '}
                        {item.student_name}
                      </p>
                      <p>
                        <strong className="text-slate-800">Email:</strong>{' '}
                        {item.student_email}
                      </p>
                      {item.phone && (
                        <p>
                          <strong className="text-slate-800">Phone:</strong>{' '}
                          {item.phone}
                        </p>
                      )}
                    </div>

                    <div className="mt-4">
                      <p className="text-sm font-semibold text-slate-800">
                        Your Message
                      </p>
                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {item.message}
                      </p>
                    </div>

                    <div className="mt-4 rounded-xl bg-blue-50 p-4">
                      <p className="font-semibold text-slate-800">
                        Provider Response
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {item.provider_response ||
                          'Waiting for provider response.'}
                      </p>
                    </div>

                    <p className="mt-3 text-xs text-slate-400">
                      Submitted: {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-7">
          {/* Provider Header */}
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Provider Dashboard
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage global opportunities and respond to student requests.
            </p>
          </div>

          {/* Provider Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <p className="text-sm font-medium text-blue-700">
                Total Opportunities
              </p>
              <h2 className="mt-2 text-3xl font-bold text-blue-950">
                {opportunities.length}
              </h2>
              <p className="mt-1 text-xs text-blue-600">
                All listed opportunities
              </p>
            </div>

            <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
              <p className="text-sm font-medium text-green-700">
                Enquiries Received
              </p>
              <h2 className="mt-2 text-3xl font-bold text-green-950">
                {enquiries.length}
              </h2>
              <p className="mt-1 text-xs text-green-600">
                Student enquiries
              </p>
            </div>

            <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
              <p className="text-sm font-medium text-purple-700">
                Counselling Requests
              </p>
              <h2 className="mt-2 text-3xl font-bold text-purple-950">
                {counsellingRequests.length}
              </h2>
              <p className="mt-1 text-xs text-purple-600">
                Student requests
              </p>
            </div>
          </div>

          {/* Provider Opportunity Loading and Error */}
          {opportunityLoading && (
            <div className={cardClass}>
              <p className="text-sm text-blue-700">
                Loading opportunities from the database...
              </p>
            </div>
          )}

          {opportunityError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-700">{opportunityError}</p>
              <button
                onClick={loadOpportunities}
                className="mt-2 text-sm font-semibold text-red-800 underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Add Opportunity */}
          <section className={cardClass}>
            <div className="mb-5">
              <h2 className="text-xl font-bold text-slate-800">
                Add Global Opportunity
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Add a university program, scholarship, internship or exchange opportunity.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Program / Opportunity Title *
                </label>
                <input
                  className={inputClass}
                  placeholder="Enter program title"
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  University / Provider Name *
                </label>
                <input
                  className={inputClass}
                  placeholder="Enter university name"
                  value={newUniversity}
                  onChange={(event) => setNewUniversity(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Country
                </label>
                <select
                  className={inputClass}
                  value={newCountry}
                  onChange={(event) => setNewCountry(event.target.value)}
                >
                  {[
                    'United Kingdom', 'Canada', 'USA', 'Australia', 'Germany',
                    'Singapore', 'New Zealand', 'France', 'Ireland', 'Japan',
                  ].map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Course / Subject *
                </label>
                <input
                  className={inputClass}
                  placeholder="Enter course or subject"
                  value={newCourse}
                  onChange={(event) => setNewCourse(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Study Level
                </label>
                <select
                  className={inputClass}
                  value={newLevel}
                  onChange={(event) => setNewLevel(event.target.value)}
                >
                  <option>Undergraduate</option>
                  <option>Postgraduate</option>
                  <option>All Levels</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Opportunity Type
                </label>
                <select
                  className={inputClass}
                  value={newType}
                  onChange={(event) => setNewType(event.target.value)}
                >
                  <option>Admission</option>
                  <option>Scholarship</option>
                  <option>Internship</option>
                  <option>Exchange</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Duration
                </label>
                <input
                  className={inputClass}
                  placeholder="Example: 2 Years"
                  value={newDuration}
                  onChange={(event) => setNewDuration(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Estimated Cost
                </label>
                <input
                  className={inputClass}
                  placeholder="Enter estimated cost"
                  value={newCost}
                  onChange={(event) => setNewCost(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Scholarship Details
                </label>
                <input
                  className={inputClass}
                  placeholder="Enter scholarship details"
                  value={newScholarship}
                  onChange={(event) => setNewScholarship(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Language Requirements
                </label>
                <input
                  className={inputClass}
                  placeholder="Example: IELTS 6.5"
                  value={newLanguage}
                  onChange={(event) => setNewLanguage(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Eligibility Requirements
                </label>
                <input
                  className={inputClass}
                  placeholder="Enter eligibility"
                  value={newEligibility}
                  onChange={(event) => setNewEligibility(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Application Deadline
                </label>
                <input
                  className={inputClass}
                  type="date"
                  value={newDeadline}
                  onChange={(event) => setNewDeadline(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Official Website *
                </label>
                <input
                  className={inputClass}
                  placeholder="https://example.com"
                  value={newWebsite}
                  onChange={(event) => setNewWebsite(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Opportunity Description
                </label>
                <textarea
                  className={inputClass}
                  rows={3}
                  placeholder="Describe the opportunity"
                  value={newDescription}
                  onChange={(event) => setNewDescription(event.target.value)}
                />
              </div>
            </div>

            <button
              onClick={addOpportunity}
              disabled={opportunitySubmitting}
              className="mt-5 rounded-xl bg-blue-800 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {opportunitySubmitting ? 'Adding...' : '+ Add Opportunity'}
            </button>
          </section>

          {/* Manage Opportunities */}
          <section className={cardClass}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-800">
                Manage Opportunities
              </h2>
              <button
                onClick={loadOpportunities}
                disabled={opportunityLoading}
                className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {opportunityLoading ? 'Refreshing...' : '↻ Refresh'}
              </button>
            </div>

            {opportunityLoading ? (
              <p className="text-sm text-slate-500">
                Loading opportunities...
              </p>
            ) : opportunities.length === 0 ? (
              <p className="text-sm text-slate-500">
                No opportunities available. Add a new opportunity above.
              </p>
            ) : (
              <div className="space-y-3">
                {opportunities.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
                  >
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-800">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {item.university} · {item.country}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {item.type}
                        </span>
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                          {item.status}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => deleteOpportunity(item.id)}
                      className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Enquiries and Counselling */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* Student Enquiries */}
            <section className={cardClass}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">
                    Student Enquiries
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Questions received from students.
                  </p>
                </div>

                <button
                  onClick={loadProviderEnquiries}
                  className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  ↻ Refresh
                </button>
              </div>

              {enquiries.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No enquiries received yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {enquiries.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-bold text-slate-800">
                          {item.name}
                        </h3>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.status.toLowerCase() === 'responded'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <p className="mt-1 break-all text-sm text-blue-700">
                        {item.email}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Phone: {item.phone || 'Not provided'}
                      </p>

                      <p className="mt-3 text-sm text-slate-600">
                        <strong>Opportunity:</strong> {item.opportunity}
                      </p>

                      <div className="mt-3 rounded-xl bg-slate-50 p-3">
                        <p className="text-sm font-semibold text-slate-800">
                          Student Message
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {item.message}
                        </p>
                      </div>

                      <div className="mt-4">
                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                          Reply to Student
                        </label>

                        <textarea
                          className={inputClass}
                          rows={3}
                          placeholder="Type your response to the student..."
                          value={replyDrafts[item.id] ?? ''}
                          onChange={(event) =>
                            setReplyDrafts((current) => ({
                              ...current,
                              [item.id]: event.target.value,
                            }))
                          }
                        />

                        {item.provider_response && (
                          <div className="mt-3 rounded-xl bg-green-50 p-3">
                            <p className="text-sm font-semibold text-green-800">
                              Previously Saved Reply
                            </p>
                            <p className="mt-1 text-sm leading-6 text-green-700">
                              {item.provider_response}
                            </p>
                          </div>
                        )}

                        <button
                          onClick={() => saveEnquiryReply(item.id)}
                          disabled={savingEnquiryId === item.id}
                          className="mt-3 rounded-xl bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {savingEnquiryId === item.id
                            ? 'Saving...'
                            : 'Send Reply'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Counselling Requests */}
            <section className={cardClass}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">
                    Counselling Requests
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Review requests and update counselling progress.
                  </p>
                </div>

                <button
                  onClick={loadCounsellingRequests}
                  className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  ↻ Refresh
                </button>
              </div>

              {counsellingRequests.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No counselling requests received yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {counsellingRequests.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-bold text-slate-800">
                          {item.name}
                        </h3>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            (counsellingStatusDrafts[item.id] || item.status) === 'Completed'
                              ? 'bg-green-100 text-green-800'
                              : (counsellingStatusDrafts[item.id] || item.status) === 'Rejected'
                                ? 'bg-red-100 text-red-800'
                                : (counsellingStatusDrafts[item.id] || item.status) === 'Approved'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {counsellingStatusDrafts[item.id] || item.status}
                        </span>
                      </div>

                      <p className="mt-1 break-all text-sm text-blue-700">
                        {item.email}
                      </p>

                      <p className="mt-3 text-sm text-slate-600">
                        <strong>Country:</strong> {item.country}
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        <strong>Preferred Date:</strong> {item.date}
                      </p>

                      <div className="mt-3 rounded-xl bg-slate-50 p-3">
                        <p className="text-sm font-semibold text-slate-800">
                          Student's Study Plans
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {item.message || 'No additional message.'}
                        </p>
                      </div>

                      <div className="mt-4">
                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                          Update Request Status
                        </label>

                        <select
                          className={inputClass}
                          value={counsellingStatusDrafts[item.id] || item.status}
                          onChange={(event) =>
                            setCounsellingStatusDrafts((current) => ({
                              ...current,
                              [item.id]: event.target.value,
                            }))
                          }
                        >
                          <option value="Pending">Pending</option>
                          <option value="Approved">Approved</option>
                          <option value="Completed">Completed</option>
                          <option value="Rejected">Rejected</option>
                        </select>

                        <label className="mb-2 mt-4 block text-sm font-semibold text-slate-700">
                          Counsellor Notes
                        </label>

                        <textarea
                          className={inputClass}
                          rows={3}
                          placeholder="Enter counselling notes or guidance for the student..."
                          value={counsellingNoteDrafts[item.id] ?? ''}
                          onChange={(event) =>
                            setCounsellingNoteDrafts((current) => ({
                              ...current,
                              [item.id]: event.target.value,
                            }))
                          }
                        />

                        {item.counsellor_notes && (
                          <div className="mt-3 rounded-xl bg-blue-50 p-3">
                            <p className="text-sm font-semibold text-blue-800">
                              Previously Saved Notes
                            </p>
                            <p className="mt-1 text-sm leading-6 text-blue-700">
                              {item.counsellor_notes}
                            </p>
                          </div>
                        )}

                        <button
                          onClick={() => saveCounsellingUpdate(item.id)}
                          disabled={savingCounsellingId === item.id}
                          className="mt-3 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {savingCounsellingId === item.id
                            ? 'Saving...'
                            : 'Save Counselling Update'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  )
}

export default OverseasEducation
