import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  applyToJob,
  formatJobDate,
  formatJobSalary,
  formatJobStatusLabel,
  jobStatusBadgeClass,
  listActiveJobs,
  listMyApplications,
  listSavedOpportunities,
  removeSavedOpportunity,
  saveOpportunity,
  type JobRecord,
  type SavedOpportunity,
  type StudentApplication,
} from '../../../services/jobsApi'

type FilterState = {
  search: string
  location: string
  skill: string
  branch: string
  graduationYear: string
  minSalary: string
  workMode: string
  jobType: string
}

const EMPTY_FILTERS: FilterState = {
  search: '',
  location: '',
  skill: '',
  branch: '',
  graduationYear: '',
  minSalary: '',
  workMode: '',
  jobType: '',
}

export function StudentJobsWorkspace({
  mode,
}: {
  mode: 'discovery' | 'search' | 'eligible'
}) {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState<JobRecord[]>([])
  const [saved, setSaved] = useState<SavedOpportunity[]>([])
  const [applications, setApplications] = useState<StudentApplication[]>([])
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [loading, setLoading] = useState(true)
  const [busyKey, setBusyKey] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadJobs = useCallback(async (activeFilters: FilterState) => {
    setError('')
    try {
      const items = await listActiveJobs({
        ...activeFilters,
        pageSize: '100',
      })
      setJobs(items)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load opportunities.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      listActiveJobs({ ...filters, pageSize: '100' }),
      listSavedOpportunities(),
      listMyApplications(),
    ])
      .then(([jobItems, savedItems, appItems]) => {
        if (!active) return
        setJobs(jobItems)
        setSaved(savedItems)
        setApplications(appItems)
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to load opportunities.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters])

  const savedByJobId = useMemo(
    () => new Map(saved.map((item) => [item.jobId, item])),
    [saved],
  )
  const appsByJobId = useMemo(
    () => new Map(applications.map((item) => [item.jobId, item])),
    [applications],
  )

  const handleToggleSave = async (job: JobRecord) => {
    setBusyKey(`save-${job.id}`)
    setError('')
    setNotice('')
    try {
      const existing = savedByJobId.get(job.id)
      if (existing) {
        await removeSavedOpportunity(existing.id)
        setSaved((current) => current.filter((item) => item.id !== existing.id))
        setNotice(`Removed "${job.title}" from saved opportunities.`)
      } else {
        const created = await saveOpportunity(job.id)
        setSaved((current) => [created, ...current])
        setNotice(`Saved "${job.title}".`)
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update saved job.')
    } finally {
      setBusyKey('')
    }
  }

  const handleApply = async (job: JobRecord) => {
    setBusyKey(`apply-${job.id}`)
    setError('')
    setNotice('')
    try {
      const created = await applyToJob(job.id)
      setApplications((current) => [created, ...current])
      setNotice(`Application submitted for "${job.title}".`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to submit application.')
    } finally {
      setBusyKey('')
    }
  }

  const headings = {
    discovery: {
      title: 'Student Job Discovery',
      subtitle: 'Published opportunities matched to your college and profile eligibility.',
    },
    search: {
      title: 'Job Search & Filters',
      subtitle: 'Search by title/company and filter by location, skills, branch, year, and disclosed salary.',
    },
    eligible: {
      title: 'Eligible Jobs',
      subtitle: 'Active openings verified against your recorded CGPA, branch, graduation year, and skills.',
    },
  }[mode]

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{headings.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{headings.subtitle}</p>
        </div>

        <nav className="flex flex-wrap gap-2" aria-label="Student job views">
          {[
            { label: 'Discovery', to: '/student/jobs', key: 'discovery' },
            { label: 'Search & Filters', to: '/student/jobs/search', key: 'search' },
            { label: 'Eligible Jobs', to: '/student/jobs/eligible', key: 'eligible' },
          ].map((tab) => (
            <Link
              key={tab.key}
              to={tab.to}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                mode === tab.key
                  ? 'bg-blue-950 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </header>

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadJobs(filters)}
            className="rounded-lg bg-rose-700 px-3 py-1 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {mode !== 'eligible' && (
        <section
          aria-label="Job search filters"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="search"
              placeholder="Search title or company..."
              value={filters.search}
              onChange={(e) => setFilters((c) => ({ ...c, search: e.target.value }))}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="search"
              placeholder="Location..."
              value={filters.location}
              onChange={(e) => setFilters((c) => ({ ...c, location: e.target.value }))}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="search"
              placeholder="Required skill..."
              value={filters.skill}
              onChange={(e) => setFilters((c) => ({ ...c, skill: e.target.value }))}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              placeholder="Min disclosed salary..."
              value={filters.minSalary}
              onChange={(e) => setFilters((c) => ({ ...c, minSalary: e.target.value }))}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="search"
              placeholder="Eligible branch..."
              value={filters.branch}
              onChange={(e) => setFilters((c) => ({ ...c, branch: e.target.value }))}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="search"
              placeholder="Graduation year..."
              value={filters.graduationYear}
              onChange={(e) => setFilters((c) => ({ ...c, graduationYear: e.target.value }))}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <select
              value={filters.workMode}
              onChange={(e) => setFilters((c) => ({ ...c, workMode: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="">All Work Modes</option>
              <option value="On-site">On-site</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Remote">Remote</option>
            </select>
            <div className="flex gap-2">
              <select
                value={filters.jobType}
                onChange={(e) => setFilters((c) => ({ ...c, jobType: e.target.value }))}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              >
                <option value="">All Types</option>
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
              </select>
              <button
                type="button"
                onClick={() => setFilters(EMPTY_FILTERS)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset
              </button>
            </div>
          </div>
        </section>
      )}

      {mode === 'discovery' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Saved Opportunities ({saved.length})
            </h2>
            {saved.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No saved jobs yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {saved.slice(0, 4).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                    <Link
                      to={`/student/jobs/${item.jobId}`}
                      className="font-medium text-blue-800 hover:underline"
                    >
                      {item.job.title} · {item.job.company}
                    </Link>
                    <button
                      type="button"
                      disabled={busyKey === `save-${item.jobId}`}
                      onClick={() => void handleToggleSave(item.job)}
                      className="text-xs font-semibold text-slate-600 hover:text-rose-700"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              My Applications ({applications.length})
            </h2>
            {applications.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No applications submitted yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {applications.slice(0, 4).map((app) => (
                  <li key={app.id} className="flex items-center justify-between gap-2 py-2">
                    <Link
                      to={`/student/jobs/${app.jobId}`}
                      className="font-medium text-slate-800 hover:underline"
                    >
                      {app.jobTitle || `Job #${app.jobId}`} · {app.company || 'Company'}
                    </Link>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                      {app.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading opportunities...</p>
      ) : jobs.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No active jobs match your eligibility and selected filters.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((job) => {
            const currentSaved = savedByJobId.get(job.id)
            const currentApp = appsByJobId.get(job.id)
            const isApplicable = job.status === 'Active' && !currentApp

            return (
              <article
                key={job.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">{job.title}</h2>
                      <p className="text-sm font-semibold text-blue-700">{job.company}</p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${jobStatusBadgeClass(job.status)}`}
                    >
                      {formatJobStatusLabel(job.status)}
                    </span>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div>
                      <dt className="font-semibold text-slate-500">Location</dt>
                      <dd>{job.location || '—'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Salary</dt>
                      <dd>{formatJobSalary(job.salary, job.salaryCurrency)}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Work Mode / Type</dt>
                      <dd>{[job.workMode, job.jobType].filter(Boolean).join(' · ') || '—'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Deadline</dt>
                      <dd>{formatJobDate(job.deadline)}</dd>
                    </div>
                  </dl>

                  {job.requiredSkills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.requiredSkills.slice(0, 5).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/student/jobs/${job.id}`)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `save-${job.id}`}
                    onClick={() => void handleToggleSave(job)}
                    className="rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                  >
                    {currentSaved ? 'Unsave' : 'Save'}
                  </button>
                  {currentApp ? (
                    <span className="self-center text-xs font-semibold text-emerald-700">
                      Applied · {currentApp.status}
                    </span>
                  ) : isApplicable && job.applicationUrl ? (
                    <a
                      href={job.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-blue-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      Apply Externally
                    </a>
                  ) : (
                    isApplicable && (
                      <button
                        type="button"
                        disabled={busyKey === `apply-${job.id}`}
                        onClick={() => void handleApply(job)}
                        className="rounded-lg bg-blue-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        {busyKey === `apply-${job.id}` ? 'Applying...' : 'Apply'}
                      </button>
                    )
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
