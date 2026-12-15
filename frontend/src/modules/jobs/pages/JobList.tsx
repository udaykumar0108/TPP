import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/useAuth'
import {
  closeJob,
  deleteJob,
  formatJobDate,
  formatJobSalary,
  formatJobStatusLabel,
  jobStatusBadgeClass,
  listJobs,
  publishJob,
  reopenJob,
  type JobRecord,
  type JobStatus,
} from '../../../services/jobsApi'

type FilterStatus = 'All' | JobStatus

export default function JobList() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [jobs, setJobs] = useState<JobRecord[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('All')
  const [scopeFilter, setScopeFilter] = useState<'all' | 'college' | 'global'>('all')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    setError('')
    try {
      setJobs(await listJobs({ pageSize: 100 }))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load jobs.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    listJobs({ pageSize: 100 })
      .then((items) => {
        if (active) setJobs(items)
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load jobs.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const canManage = (job: JobRecord) =>
    user?.role === 'HR'
      ? job.collegeId === null
      : user?.role === 'TPO' && user.collegeId !== null && job.collegeId === user.collegeId

  const filteredJobs = useMemo(() => {
    const term = search.trim().toLowerCase()
    return jobs.filter((job) => {
      const matchesSearch =
        !term ||
        job.title.toLowerCase().includes(term) ||
        job.company.toLowerCase().includes(term) ||
        (job.location ?? '').toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'All' || job.status === statusFilter
      const matchesScope =
        scopeFilter === 'all' ||
        (scopeFilter === 'college' && user?.collegeId !== null && job.collegeId === user?.collegeId) ||
        (scopeFilter === 'global' && job.collegeId === null)
      return matchesSearch && matchesStatus && matchesScope
    })
  }, [jobs, search, statusFilter, scopeFilter, user?.collegeId])

  const handleTransition = async (job: JobRecord, action: 'publish' | 'close' | 'reopen') => {
    setBusyId(job.id)
    setError('')
    try {
      const updated =
        action === 'publish'
          ? await publishJob(job.id)
          : action === 'close'
            ? await closeJob(job.id)
            : await reopenJob(job.id)
      if (action === 'publish') {
        navigate(`/jobs/${updated.id}/published`, { state: { job: updated } })
        return
      }
      await reload()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update job status.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (job: JobRecord) => {
    if (!window.confirm(`Delete "${job.title}"? Jobs with applications cannot be deleted.`)) {
      return
    }
    setBusyId(job.id)
    setError('')
    try {
      await deleteJob(job.id)
      await reload()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to delete job.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job List</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, publish, close, reopen, or review applicants for job openings.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/jobs/dashboard')}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate('/jobs/create')}
            className="rounded-xl bg-blue-950 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            + Create Job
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

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, company, or location..."
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Published</option>
          <option value="Draft">Draft</option>
          <option value="Closed">Closed</option>
          <option value="Expired">Expired</option>
        </select>

        {user?.role === 'TPO' ? (
          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value as 'all' | 'college' | 'global')}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
          >
            <option value="all">All Visible Jobs</option>
            <option value="college">My College Only</option>
            <option value="global">Global HR Jobs</option>
          </select>
        ) : (
          <div className="flex items-center justify-end text-sm font-medium text-slate-600">
            {filteredJobs.length} job(s) shown
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Title &amp; Company</th>
                <th className="px-4 py-3">Location &amp; Mode</th>
                <th className="px-4 py-3">Salary</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    Loading jobs...
                  </td>
                </tr>
              ) : filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No jobs match the current search or filters.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => {
                  const manageable = canManage(job)
                  const isBusy = busyId === job.id
                  return (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/jobs/${job.id}`)}
                          className="font-semibold text-blue-800 hover:underline text-left"
                        >
                          {job.title}
                        </button>
                        <p className="text-xs text-slate-500">
                          {job.company} · {job.collegeId === null ? 'Global' : 'College-specific'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {job.location || '—'} {job.workMode ? `· ${job.workMode}` : ''}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatJobSalary(job.salary, job.salaryCurrency)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatJobDate(job.deadline)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${jobStatusBadgeClass(job.status)}`}
                        >
                          {formatJobStatusLabel(job.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/jobs/${job.id}`)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          View
                        </button>
                        {manageable && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => navigate(`/jobs/${job.id}/edit`)}
                              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                              Edit
                            </button>
                            {job.status === 'Draft' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleTransition(job, 'publish')}
                                className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                Publish
                              </button>
                            )}
                            {job.status === 'Active' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleTransition(job, 'close')}
                                className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                              >
                                Close
                              </button>
                            )}
                            {(job.status === 'Closed' || job.status === 'Expired') && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleTransition(job, 'reopen')}
                                className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                Reopen
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => navigate(`/jobs/${job.id}/applicants`)}
                              className="rounded-lg border border-blue-300 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                            >
                              Applicants
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(job)}
                              className="rounded-lg bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
