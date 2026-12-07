
import { useMemo, useState } from 'react'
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

type SavedJob = {
  id: string
  title?: string
  company?: string
  companyName?: string
  description?: string
  category?: string
  location?: string
  employmentType?: string
  workMode?: string
  salary?: string | number
  currency?: string
  skills?: string | string[]
  deadline?: string
  status?: string
  visibility?: string
  degree?: string | string[]
  branches?: string | string[]
  graduationYears?: string | string[]
  cgpa?: string
  backlogs?: string
  experience?: string | number
  targetColleges?: string | string[]
  recruitmentStages?: string | string[]
  contactInformation?: string
}

function normalize(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

function formatDeadline(date?: string) {
  if (!date) return 'Not specified'

  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [year, month, day] = date.split('-').map(Number)

    return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return date
  }

  return parsedDate.toLocaleDateString('en-IN')
}

function formatSalary(salary?: string | number, currency?: string) {
  if (
    salary === undefined ||
    salary === null ||
    String(salary).trim() === ''
  ) {
    return 'Not disclosed'
  }

  const currencySymbols: Record<string, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
  }

  const currencyCode = currency?.trim().toUpperCase() || 'INR'
  const symbol = currencySymbols[currencyCode] || `${currencyCode} `

  const salaryValue = String(salary).trim()

  if (/^[₹$€£]/.test(salaryValue)) {
    return salaryValue
  }

  if (/^\d+(\.\d+)?$/.test(salaryValue)) {
    const formattedAmount = Number(salaryValue).toLocaleString('en-IN')
    return `${symbol}${formattedAmount}`
  }

  return `${symbol}${salaryValue}`
}

function toList(value?: string | string[]) {
  if (!value) return []

  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function StudentJobDiscovery() {
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  const [jobs] = useState<Job[]>(() => {
    try {
      const storedData = localStorage.getItem('tpp_jobs')

      const savedJobs: SavedJob[] = storedData
        ? JSON.parse(storedData)
        : []

      if (!Array.isArray(savedJobs)) {
        return []
      }

      const publishedJobs: Job[] = savedJobs
        .filter((job) => normalize(job.status) === 'open')
        .map((job) => ({
          id: job.id,
          title: job.title || 'Untitled Job',
          company:
            job.companyName || job.company || 'Company not specified',
          category: job.category || 'Not specified',
          location: job.location || 'Not specified',
          type: job.employmentType || 'Not specified',
          workMode: job.workMode || 'Not specified',
          salary: formatSalary(job.salary, job.currency),
          skills: toList(job.skills),
          deadline: formatDeadline(job.deadline),
          status: job.status || 'OPEN',
          visibility: job.visibility || 'Not specified',
          description: job.description,
          degree: Array.isArray(job.degree)
            ? job.degree.join(', ')
            : job.degree,
          branches: toList(job.branches).join(', '),
          graduationYears: Array.isArray(job.graduationYears)
            ? job.graduationYears.join(', ')
            : job.graduationYears,
          cgpa: job.cgpa,
          backlogs: job.backlogs,
          experience:
            job.experience !== undefined
              ? String(job.experience)
              : undefined,
          targetColleges: toList(job.targetColleges).join(', '),
          recruitmentStages: toList(job.recruitmentStages).join(', '),
          contactInformation: job.contactInformation,
        }))

      return publishedJobs
    } catch (error) {
      console.error('Unable to load published jobs:', error)
      return []
    }
  })

  // Search across title, company, location, skills and description.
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
        job.degree,
        job.branches,
        job.graduationYears,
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
            {filteredJobs.length} jobs found
          </span>
        </div>

        {/* Job Cards */}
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
                <p>📍 {job.location}</p>
                <p>💼 {job.type}</p>
                <p>🏢 {job.workMode}</p>
                <p>💰 {job.salary}</p>
                <p>📅 Deadline: {job.deadline}</p>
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

        {/* Empty State */}
        {filteredJobs.length === 0 && (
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
