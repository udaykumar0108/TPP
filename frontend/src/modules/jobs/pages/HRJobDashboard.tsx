
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type JobStatus = 'Published' | 'Draft' | 'Closed' | 'Expired' | 'Archived'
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
  salary_min: string
  salary_max: string
  currency: string
  application_deadline: string
  company_id: number
company_name: string | null
recruiter_id: number
  status: string
  created_at: string
  updated_at: string
}

type Job = {
  id: number
  title: string
  companyName: string
  location: string
  status: JobStatus
  createdDate: string
}

function getDisplayStatus(status?: string): JobStatus {
  const normalized = String(status || '').toUpperCase()

  if (normalized === 'OPEN' || normalized === 'PUBLISHED') {
    return 'Published'
  }

  if (normalized === 'DRAFT') return 'Draft'
  if (normalized === 'CLOSED') return 'Closed'
  if (normalized === 'EXPIRED') return 'Expired'

  return 'Archived'
}

const HRJobDashboard = () => {
  const navigate = useNavigate()

  const [selectedFilter, setSelectedFilter] = useState<FilterStatus>('All')
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(
        'http://localhost:8000/api/jobs/dashboard'
      )

      if (!response.ok) {
        throw new Error('Unable to fetch dashboard jobs')
      }

      const data: ApiJob[] = await response.json()

      const formattedJobs: Job[] = data.map((job) => ({
         id: job.id,
         title: job.title,
         companyName: job.company_name?.trim() || 'Company not specified',
         location: job.location,
         status: getDisplayStatus(job.status),
         createdDate: job.created_at,
      }))

      setJobs(formattedJobs)
    } catch (err) {
      console.error('Dashboard fetch error:', err)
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

  const jobStats: {
    title: string
    count: number
    filter: FilterStatus
    color: string
  }[] = [
    {
      title: 'Total Jobs',
      count: jobs.length,
      filter: 'All',
      color: 'bg-purple-100 text-purple-700',
    },
    {
      title: 'Published Jobs',
      count: jobs.filter((job) => job.status === 'Published').length,
      filter: 'Published',
      color: 'bg-green-100 text-green-700',
    },
    {
      title: 'Draft Jobs',
      count: jobs.filter((job) => job.status === 'Draft').length,
      filter: 'Draft',
      color: 'bg-yellow-100 text-yellow-700',
    },
    {
      title: 'Closed Jobs',
      count: jobs.filter((job) => job.status === 'Closed').length,
      filter: 'Closed',
      color: 'bg-red-100 text-red-700',
    },
  ]

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) =>
      selectedFilter === 'All'
        ? true
        : job.status === selectedFilter
    )
  }, [jobs, selectedFilter])

  return (
    <div className="w-full bg-[#FAF9FF] p-4 sm:p-6">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#2E1065]">
              HR Job Dashboard
            </h1>
            <p className="mt-2 text-slate-500">
              Manage your job postings and track recruitment activity.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate('/jobs/tpo-view')}
              className="rounded-xl border border-purple-200 bg-white px-5 py-3 font-semibold text-[#6D28D9] shadow-sm transition hover:bg-purple-50 hover:shadow-md"
            >
              TPO Job View
            </button>

            <button
              onClick={() => navigate('/jobs/create')}
              className="rounded-xl bg-[#6D28D9] px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-[#5B21B6] hover:shadow-md"
            >
              + Create New Job
            </button>
          </div>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {jobStats.map((stat) => (
            <button
              key={stat.title}
              type="button"
              onClick={() => setSelectedFilter(stat.filter)}
              aria-pressed={selectedFilter === stat.filter}
              className={`rounded-xl border bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${
                selectedFilter === stat.filter
                  ? 'border-[#7C3AED] ring-2 ring-[#C4B5FD] shadow-md'
                  : 'border-purple-100 hover:border-purple-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {stat.title}
                </p>

                <span className="text-xl text-[#8B5CF6]">
                  {stat.filter === 'All' && '▦'}
                  {stat.filter === 'Published' && '✓'}
                  {stat.filter === 'Draft' && '✎'}
                  {stat.filter === 'Closed' && '■'}
                </span>
              </div>

              <h2 className="mt-3 text-3xl font-bold text-[#2E1065]">
                {loading ? '...' : stat.count}
              </h2>

              <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${stat.color}`}>
                {selectedFilter === stat.filter ? 'Selected' : 'View Jobs'}
              </span>
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-purple-100 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-100 p-6">
            <div>
              <h2 className="text-xl font-bold text-[#2E1065]">
                {selectedFilter === 'All'
                  ? 'Recent Job Postings'
                  : `${selectedFilter} Jobs`}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {loading
                  ? 'Loading jobs...'
                  : `${filteredJobs.length} job records displayed`}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {selectedFilter !== 'All' && (
                <button
                  onClick={() => setSelectedFilter('All')}
                  className="rounded-lg bg-purple-50 px-3 py-2 text-sm font-semibold text-purple-700 transition hover:bg-purple-100"
                >
                  Clear Filter
                </button>
              )}

              <button
                onClick={() => navigate('/jobs/list')}
                className="text-sm font-semibold text-[#6D28D9] hover:text-[#4C1D95]"
              >
                View All →
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#F5F3FF] text-sm text-[#6B5B85]">
                <tr>
                  <th className="px-6 py-4">Job Title</th>
                  <th className="px-6 py-4">Company</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                      Loading job postings...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center">
                      <p className="font-semibold text-red-600">{error}</p>
                      <button
                        onClick={fetchJobs}
                        className="mt-4 rounded-lg bg-purple-600 px-4 py-2 font-semibold text-white hover:bg-purple-700"
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ) : filteredJobs.length > 0 ? (
                  filteredJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="border-t border-purple-50 transition hover:bg-[#FAF9FF]"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {job.title}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {job.companyName}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {job.location || '—'}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            job.status === 'Published'
                              ? 'bg-green-100 text-green-700'
                              : job.status === 'Draft'
                                ? 'bg-yellow-100 text-yellow-700'
                                : job.status === 'Closed'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {job.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center">
                      <div className="text-4xl text-purple-300">▤</div>
                      <p className="mt-3 font-semibold text-[#4C1D95]">
                        No jobs found
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Create or publish jobs to see them here.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Dashboard data is loaded from the FastAPI backend.
          </p>

          <button
            onClick={fetchJobs}
            disabled={loading}
            className="text-sm font-semibold text-[#6D28D9] hover:text-[#4C1D95] disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default HRJobDashboard
