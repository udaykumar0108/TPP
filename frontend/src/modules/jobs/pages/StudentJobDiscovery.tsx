
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type Job = {
  id: string
  title: string
  company: string
  category?: string
  location: string
  type: string
  workMode?: string
  salary: string
  skills: string[]
  deadline: string
  status: string
  visibility?: string
  description?: string
  degree?: string
  branches?: string
  graduationYears?: string
  cgpa?: string
  backlogs?: string
  experience?: string
  targetColleges?: string
  recruitmentStages?: string
  contactInformation?: string
}

type ApiJob = {
  id: number
  company_id: number
  company_name?: string | null
  recruiter_id: number
  title: string
  description: string
  category: string | null
  employment_type: string
  work_mode: string
  location: string
  required_skills: string[]

  // Eligibility criteria from backend
  degree?: string | null
  branches?: string[] | null
  graduation_years?: string[] | null
  cgpa?: number | string | null
  backlogs?: string | null
  experience?: string | null
  target_colleges?: string[] | null
  visibility?: string

  // Salary details
  salary_min: string | number | null
  salary_max: string | number | null
  currency: string | null

  // Application details
  application_deadline: string | null
  status: string
  created_at?: string
  updated_at?: string
}

const API_URL = 'http://localhost:8000/api/jobs'

function normalize(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

function formatDeadline(date?: string | null): string {
  if (!date) {
    return 'Not specified'
  }

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return date
  }

  return parsedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatSalaryRange(
  min?: string | number | null,
  max?: string | number | null,
  currency?: string,
): string {
  const minValue = min == null ? null : Number(min)
  const maxValue = max == null ? null : Number(max)

  if (
    (minValue === null || !Number.isFinite(minValue)) &&
    (maxValue === null || !Number.isFinite(maxValue))
  ) {
    return 'Not disclosed'
  }

  // Zero or negative salary values are treated as undisclosed.
  if (
    (minValue === null || minValue <= 0) &&
    (maxValue === null || maxValue <= 0)
  ) {
    return 'Not disclosed'
  }

  const currencyCode = currency?.trim().toUpperCase() || 'INR'

  try {
    const formatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currencyCode,
      maximumFractionDigits: 0,
    })

    if (
      minValue !== null &&
      minValue > 0 &&
      maxValue !== null &&
      maxValue > 0
    ) {
      return `${formatter.format(minValue)} - ${formatter.format(maxValue)}`
    }

    if (minValue !== null && minValue > 0) {
      return `From ${formatter.format(minValue)}`
    }

    if (maxValue !== null && maxValue > 0) {
      return `Up to ${formatter.format(maxValue)}`
    }
  } catch {
    // Invalid currency codes should not stop job loading.
    const formatAmount = (amount: number) =>
      amount.toLocaleString('en-IN', {
        maximumFractionDigits: 0,
      })

    if (
      minValue !== null &&
      minValue > 0 &&
      maxValue !== null &&
      maxValue > 0
    ) {
      return `${formatAmount(minValue)} - ${formatAmount(maxValue)} ${currencyCode}`
    }

    if (minValue !== null && minValue > 0) {
      return `From ${formatAmount(minValue)} ${currencyCode}`
    }

    if (maxValue !== null && maxValue > 0) {
      return `Up to ${formatAmount(maxValue)} ${currencyCode}`
    }
  }

  return 'Not disclosed'
}

function StudentJobDiscovery() {
  const [search, setSearch] = useState('')
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const navigate = useNavigate()

  // Fetch published jobs from FastAPI backend.
  const loadJobs = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(API_URL)

      if (!response.ok) {
        throw new Error(
          `Unable to fetch jobs. Server returned ${response.status}.`,
        )
      }

      const data: ApiJob[] = await response.json()

      if (!Array.isArray(data)) {
        throw new Error('Invalid jobs data received from backend.')
      }

      // Convert backend snake_case fields into frontend fields.
      const mappedJobs: Job[] = data.map((job) => ({
        id: String(job.id),

        title: job.title || 'Untitled Job',

        // Display actual company name from PostgreSQL.
        company: job.company_name?.trim() || 'Company not specified',

        category: job.category || 'Not specified',

        location: job.location || 'Not specified',

        type: job.employment_type || 'Not specified',

        workMode: job.work_mode || 'Not specified',

        salary: formatSalaryRange(
          job.salary_min,
          job.salary_max,
          job.currency || undefined,
        ),

        skills: Array.isArray(job.required_skills)
          ? job.required_skills.filter(
              (skill) => typeof skill === 'string',
            )
          : [],

        deadline: formatDeadline(job.application_deadline),

        status: job.status || 'OPEN',

        // Eligibility criteria from backend
        visibility: job.visibility || 'Public',
        description: job.description || 'No description provided.',
        degree: job.degree || undefined,
        branches: job.branches?.join(', ') || undefined,
        graduationYears: job.graduation_years?.join(', ') || undefined,
        cgpa: job.cgpa != null ? String(job.cgpa) : undefined,
        backlogs: job.backlogs || undefined,
        experience: job.experience || undefined,
        targetColleges: job.target_colleges?.join(', ') || undefined,

        // Not yet stored in backend
        recruitmentStages: undefined,
        contactInformation: undefined,
      }))

      setJobs(mappedJobs)
    } catch (err) {
      console.error('Unable to load jobs:', err)

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the backend.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadJobs()
  }, [loadJobs])

  // Search across available job information.
  const filteredJobs = useMemo(() => {
    const searchTerm = normalize(search)

    if (!searchTerm) {
      return jobs
    }

    return jobs.filter((job) => {
      const searchableText = [
        job.title,
        job.company,
        job.category,
        job.location,
        job.type,
        job.workMode,
        job.description,
        ...job.skills,
      ]
        .map(normalize)
        .join(' ')

      return searchableText.includes(searchTerm)
    })
  }, [jobs, search])

  const clearSearch = () => {
    setSearch('')
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">

        {/* Page Header */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-blue-600">
            Student Portal / Job Discovery
          </p>

          <h1 className="text-3xl font-bold text-slate-800">
            Discover Jobs
          </h1>

          <p className="mt-2 text-slate-500">
            Explore job opportunities and find the right career for you.
          </p>
        </div>

        {/* Search */}
        <div className="mb-8 rounded-xl bg-white p-5 shadow-sm">
          <label className="mb-2 block font-semibold text-slate-700">
            Search Jobs
          </label>

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search job title, company, skills or location..."
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          />

          {search && (
            <button
              onClick={clearSearch}
              className="mt-3 text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              Clear Search
            </button>
          )}
        </div>

        {/* Available Opportunities */}
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">
            Available Opportunities
          </h2>

          <span className="text-sm text-slate-500">
            {loading ? 'Loading...' : `${filteredJobs.length} jobs found`}
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-xl bg-white p-10 text-center text-slate-600 shadow-sm">
            Loading jobs from server...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
            <h3 className="font-semibold text-red-700">
              Unable to load jobs
            </h3>

            <p className="mt-2 text-sm text-slate-600">
              {error}
            </p>

            <button
              onClick={() => void loadJobs()}
              className="mt-4 rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Job Cards */}
        {!loading && !error && (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">
                      {job.title}
                    </h3>

                    <p className="mt-1 text-slate-500">
                      {job.company}
                    </p>
                  </div>

                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    Published
                  </span>
                </div>

                <div className="space-y-2 text-sm text-slate-600">
                  <p>Location: {job.location}</p>
                  <p>Employment: {job.type}</p>
                  <p>Work Mode: {job.workMode}</p>
                  <p>Salary: {job.salary}</p>
                  <p>Deadline: {job.deadline}</p>
                </div>

                {/* Required Skills */}
                <div className="mt-4">
                  <p className="mb-2 text-sm font-semibold text-slate-700">
                    Required Skills
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {job.skills.length > 0 ? (
                      job.skills.map((skill, index) => (
                        <span
                          key={`${skill}-${index}`}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-slate-500">
                        Not specified
                      </span>
                    )}
                  </div>
                </div>

                {/* View Job Details */}
                <button
                  onClick={() =>
                    navigate('/jobs/student-details', {
                      state: { job },
                    })
                  }
                  className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700"
                >
                  View Job Details
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredJobs.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h3 className="text-lg font-semibold text-slate-700">
              {jobs.length === 0
                ? 'No published jobs available'
                : 'No jobs found'}
            </h3>

            <p className="mt-2 text-slate-500">
              {jobs.length === 0
                ? 'New job opportunities will appear here once HR publishes them.'
                : 'Try searching with another job title, company or skill.'}
            </p>

            {search && (
              <button
                onClick={clearSearch}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
              >
                Clear Search
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  )
}

export default StudentJobDiscovery
