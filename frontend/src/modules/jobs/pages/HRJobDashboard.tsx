import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/useAuth'
import {
  formatJobDate,
  formatJobStatusLabel,
  jobStatusBadgeClass,
  listJobs,
  type JobRecord,
  type JobStatus,
} from '../../../services/jobsApi'

type FilterStatus = 'All' | JobStatus

export default function HRJobDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [selectedFilter, setSelectedFilter] = useState<FilterStatus>('All')
  const [jobs, setJobs] = useState<JobRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    listJobs({ pageSize: 100 })
      .then((items) => {
        if (active) setJobs(items)
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to load job dashboard.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const stats = useMemo(() => {
    const published = jobs.filter((job) => job.status === 'Active').length
    const draft = jobs.filter((job) => job.status === 'Draft').length
    const closed = jobs.filter((job) => job.status === 'Closed' || job.status === 'Expired').length
    return [
      { title: 'Total Jobs', count: jobs.length, filter: 'All' as FilterStatus },
      { title: 'Published Jobs', count: published, filter: 'Active' as FilterStatus },
      { title: 'Draft Jobs', count: draft, filter: 'Draft' as FilterStatus },
      { title: 'Closed / Expired', count: closed, filter: 'Closed' as FilterStatus },
    ]
  }, [jobs])

  const filteredJobs = useMemo(() => {
    if (selectedFilter === 'All') return jobs
    if (selectedFilter === 'Closed') {
      return jobs.filter((job) => job.status === 'Closed' || job.status === 'Expired')
    }
    return jobs.filter((job) => job.status === selectedFilter)
  }, [jobs, selectedFilter])

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user?.role === 'TPO' ? 'College Job Management' : 'HR Job Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create drafts, publish openings, manage eligibility rules, and track applicants.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {user?.role === 'TPO' && (
            <button
              type="button"
              onClick={() => navigate('/jobs/tpo-view')}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              TPO Job View
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/jobs/list')}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            All Jobs
          </button>
          <button
            type="button"
            onClick={() => navigate('/jobs/create')}
            className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            + Create New Job
          </button>
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      <div className="desk-metrics grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <button
            key={stat.title}
            type="button"
            aria-pressed={selectedFilter === stat.filter}
              onClick={() => setSelectedFilter(stat.filter)}
            className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition ${
              selectedFilter === stat.filter
                ? 'border-blue-600 ring-2 ring-blue-200'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <p className="text-sm font-medium text-slate-500">{stat.title}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {loading ? '...' : stat.count}
            </p>
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {selectedFilter === 'All'
                ? 'Recent Job Postings'
                : `${formatJobStatusLabel(selectedFilter)} Jobs`}
            </h2>
            <p className="text-sm text-slate-500">
              {loading ? 'Loading jobs...' : `${filteredJobs.length} job(s)`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/jobs/list')}
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            Manage Job List →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-5 py-3">Job Title</th>
                <th className="px-5 py-3">Company</th>
                <th className="px-5 py-3">Location</th>
                <th className="px-5 py-3">Deadline</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {!loading && filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    No job postings found. Click &ldquo;+ Create New Job&rdquo; to post an opening.
                  </td>
                </tr>
              ) : (
                filteredJobs.slice(0, 12).map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      <button
                        type="button"
                        onClick={() => navigate(`/jobs/${job.id}`)}
                        className="text-left text-blue-800 hover:underline"
                      >
                        {job.title}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{job.company}</td>
                    <td className="px-5 py-3.5 text-slate-600">{job.location || '—'}</td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatJobDate(job.deadline)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${jobStatusBadgeClass(job.status)}`}
                      >
                        {formatJobStatusLabel(job.status)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate(`/jobs/${job.id}`)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/jobs/${job.id}/applicants`)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Applicants
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
