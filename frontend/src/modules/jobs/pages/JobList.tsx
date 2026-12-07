
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

type JobStatus = 'Open' | 'Draft' | 'Closed' | 'Expired'

type JobListItem = {
  id: string
  title: string
  location: string
  type: string
  postedDate: string
  deadline: string
  status: JobStatus
}

type SavedJob = {
  id: string
  title?: string
  companyName?: string
  company?: string
  location?: string
  employmentType?: string
  createdDate?: string
  publishedDate?: string
  deadline?: string
  status?: string
  [key: string]: unknown
}

function formatDate(date?: string) {
  if (!date) return '-'

  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date
  }

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return date
  }

  return parsedDate.toISOString().slice(0, 10)
}

// Load saved jobs and remove only the old incomplete default draft.
function getSavedJobs(): SavedJob[] {
  try {
    const storedData = localStorage.getItem('tpp_jobs')

    const savedJobs: SavedJob[] = storedData
      ? JSON.parse(storedData)
      : []

    if (!Array.isArray(savedJobs)) {
      return []
    }

    const cleanedJobs = savedJobs.filter((job) => {
      const isOldDefaultPythonDraft =
        job.title?.trim().toLowerCase() === 'python developer' &&
        !job.location?.trim() &&
        !job.employmentType?.trim() &&
        !job.deadline?.trim() &&
        job.status === 'DRAFT'

      return !isOldDefaultPythonDraft
    })

    if (cleanedJobs.length !== savedJobs.length) {
      localStorage.setItem(
        'tpp_jobs',
        JSON.stringify(cleanedJobs)
      )
    }

    return cleanedJobs
  } catch (error) {
    console.error('Unable to load saved jobs:', error)
    return []
  }
}

function mapJobs(savedJobs: SavedJob[]): JobListItem[] {
  const statusMap: Record<string, JobStatus> = {
    OPEN: 'Open',
    DRAFT: 'Draft',
    CLOSED: 'Closed',
    EXPIRED: 'Expired',
    ARCHIVED: 'Closed',
  }

  return savedJobs.map((job) => ({
    id: job.id,
    title: job.title || 'Untitled Job',
    location: job.location || '-',
    type: job.employmentType || '-',
    postedDate: formatDate(
      job.publishedDate || job.createdDate
    ),
    deadline: formatDate(job.deadline),
    status: statusMap[job.status || 'DRAFT'] || 'Draft',
  }))
}

function JobList() {
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [jobs, setJobs] = useState<JobListItem[]>(() =>
    mapJobs(getSavedJobs())
  )

  // Close an open job and update localStorage.
  const handleCloseJob = (job: JobListItem) => {
    const confirmed = window.confirm(
      `Are you sure you want to close "${job.title}"?`
    )

    if (!confirmed) return

    try {
      const savedJobs = getSavedJobs()

      const updatedSavedJobs = savedJobs.map((savedJob) =>
        savedJob.id === job.id
          ? { ...savedJob, status: 'CLOSED' }
          : savedJob
      )

      localStorage.setItem(
        'tpp_jobs',
        JSON.stringify(updatedSavedJobs)
      )

      setJobs((previousJobs) =>
        previousJobs.map((item) =>
          item.id === job.id
            ? { ...item, status: 'Closed' }
            : item
        )
      )

      alert('Job closed successfully!')
    } catch (error) {
      console.error('Unable to close job:', error)
      alert('Unable to close job. Please try again.')
    }
  }

  // Search and status filtering.
  const filteredJobs = jobs.filter((job) => {
    const searchText = search.toLowerCase().trim()

    const matchesSearch =
      job.title.toLowerCase().includes(searchText) ||
      job.location.toLowerCase().includes(searchText)

    const matchesStatus =
      statusFilter === 'All' ||
      job.status === statusFilter

    return matchesSearch && matchesStatus
  })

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
            onChange={(e) => setStatusFilter(e.target.value)}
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
                {filteredJobs.map((job) => (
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
                ))}

                {/* Empty State */}
                {filteredJobs.length === 0 && (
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

        {/* Job Count */}
        <p className="mt-4 text-sm text-slate-500">
          Showing {filteredJobs.length} of {jobs.length} jobs
        </p>

      </div>
    </div>
  )
}

export default JobList
