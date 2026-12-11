
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type JobStatus = 'Open' | 'Draft' | 'Closed' | 'Expired'
type FilterStatus = 'All' | JobStatus

type ApiJob = {
  id: number
  title: string
  description: string
  category: string
  employment_type: string
  work_mode: string
  location: string
  required_skills: string[]
  salary_min: string | null
  salary_max: string | null
  currency: string
  application_deadline: string
  company_id: number
  company_name: string | null
  recruiter_id: number
  status: string
  created_at: string
  updated_at: string
}

type JobListItem = {
  id: number
  title: string
  location: string
  type: string
  postedDate: string
  deadline: string
  status: JobStatus
}

function formatDate(date?: string) {
  if (!date) return '-'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return date
  }

  return parsedDate.toISOString().slice(0, 10)
}

function getDisplayStatus(status?: string): JobStatus {
  const normalized = String(status || '').toUpperCase()

  if (normalized === 'OPEN' || normalized === 'PUBLISHED') {
    return 'Open'
  }

  if (normalized === 'DRAFT') return 'Draft'
  if (normalized === 'CLOSED') return 'Closed'
  if (normalized === 'EXPIRED') return 'Expired'

  return 'Closed'
}

function mapJobs(data: ApiJob[]): JobListItem[] {
  return data.map((job) => ({
    id: job.id,
    title: job.title || 'Untitled Job',
    location: job.location || '-',
    type: job.employment_type || '-',
    postedDate: formatDate(job.created_at),
    deadline: formatDate(job.application_deadline),
    status: getDisplayStatus(job.status),
  }))
}

function JobList() {
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('All')
  const [jobs, setJobs] = useState<JobListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch all jobs directly from FastAPI/PostgreSQL.
  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(
        'http://localhost:8000/api/jobs/dashboard'
      )

      if (!response.ok) {
        throw new Error('Unable to fetch jobs from database')
      }

      const data: ApiJob[] = await response.json()

      setJobs(mapJobs(data))
    } catch (err) {
      console.error('Job list fetch error:', err)

      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while loading jobs'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  // Close a job in the backend database.
  const handleCloseJob = async (job: JobListItem) => {
    const confirmed = window.confirm(
      `Are you sure you want to close "${job.title}"?`
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `http://localhost:8000/api/jobs/${job.id}/close`,
        {
          method: 'POST',
        }
      )

      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.detail || 'Unable to close job')
      }

      alert('Job closed successfully!')

      // Refresh jobs from the database.
      await fetchJobs()
    } catch (err) {
      console.error('Unable to close job:', err)

      alert(
        err instanceof Error
          ? err.message
          : 'Unable to close job. Please try again.'
      )
    }
  }

  // Search and status filtering.
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const searchText = search.toLowerCase().trim()

      const matchesSearch =
        job.title.toLowerCase().includes(searchText) ||
        job.location.toLowerCase().includes(searchText)

      const matchesStatus =
        statusFilter === 'All' ||
        job.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [jobs, search, statusFilter])

  // Status badge colors.
  const statusStyle = (status: JobStatus) => {
    switch (status) {
      case 'Open':
        return 'bg-green-100 text-green-700'

      case 'Draft':
        return 'bg-yellow-100 text-yellow-700'

      case 'Closed':
        return 'bg-red-100 text-red-700'

      case 'Expired':
        return 'bg-slate-200 text-slate-700'

      default:
        return 'bg-slate-200 text-slate-700'
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              Job List
            </h1>

            <p className="mt-2 text-slate-500">
              View and manage all your job postings.
            </p>
          </div>

          <button
            onClick={() => navigate('/jobs/create')}
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            + Create New Job
          </button>
        </div>

        {/* Search and Status Filter */}
        <div className="mb-6 flex flex-wrap gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <input
            type="text"
            placeholder="Search job title or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-60 flex-1 rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          />

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as FilterStatus)
            }
            className="rounded-lg border border-slate-300 px-4 py-3"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Draft">Draft</option>
            <option value="Closed">Closed</option>
            <option value="Expired">Expired</option>
          </select>
        </div>

        {/* Jobs Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-100 text-sm text-slate-600">
                <tr>
                  <th className="px-5 py-4">Job Title</th>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Employment</th>
                  <th className="px-5 py-4">Posted Date</th>
                  <th className="px-5 py-4">Deadline</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                      Loading jobs from database...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center">
                      <p className="font-semibold text-red-600">
                        {error}
                      </p>

                      <button
                        onClick={fetchJobs}
                        className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ) : filteredJobs.length > 0 ? (
                  filteredJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="border-t border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {job.title}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {job.location}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {job.type}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {job.postedDate}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {job.deadline}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(job.status)}`}
                        >
                          {job.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            onClick={() =>
                              navigate('/jobs/details', {
                                state: { job },
                              })
                            }
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            View
                          </button>

                          <button
                            onClick={() =>
                              navigate('/jobs/edit', {
                                state: { jobId: job.id },
                              })
                            }
                            className="font-semibold text-green-600 hover:underline"
                          >
                            Edit
                          </button>

                          {job.status === 'Open' && (
                            <button
                              onClick={() => handleCloseJob(job)}
                              className="font-semibold text-red-600 hover:underline"
                            >
                              Close Job
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-slate-500"
                    >
                      {jobs.length === 0
                        ? 'No jobs available. Create your first job posting.'
                        : 'No jobs found. Try changing your search or filter.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Job Count and Refresh */}
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Showing {filteredJobs.length} of {jobs.length} jobs
          </p>

          <button
            onClick={fetchJobs}
            disabled={loading}
            className="text-sm font-semibold text-blue-600 hover:text-blue-800 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>

      </div>
    </div>
  )
}

export default JobList
