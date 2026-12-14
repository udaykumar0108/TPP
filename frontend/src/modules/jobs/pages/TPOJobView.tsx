import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/useAuth'
import {
  announceJobToStudents,
  formatJobDate,
  formatJobSalary,
  listActiveJobs,
  type JobRecord,
} from '../../../services/jobsApi'

export default function TPOJobView() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [jobs, setJobs] = useState<JobRecord[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    listActiveJobs({ pageSize: '100' })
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

  const filteredJobs = useMemo(() => {
    const term = search.trim().toLowerCase()
    return jobs.filter((job) => {
      if (!term) return true
      return (
        job.title.toLowerCase().includes(term) ||
        job.company.toLowerCase().includes(term) ||
        (job.location ?? '').toLowerCase().includes(term)
      )
    })
  }, [jobs, search])

  const handleAnnounce = async (job: JobRecord) => {
    setBusyId(job.id)
    setError('')
    setNotice('')
    try {
      const result = await announceJobToStudents(job.id)
      if (result.alreadyAnnounced) {
        setNotice(`"${job.title}" was already announced to students in your college.`)
      } else {
        setNotice(
          `Announced "${job.title}" to ${result.notifiedCount} active student account(s).`,
        )
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to announce job.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">TPO Job View</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review active jobs visible to your college, inspect eligibility and deadlines, and notify students.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/jobs/dashboard')}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Manage College Jobs
        </button>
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
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search jobs by title, company, or location..."
          className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
        />
      </div>

      {loading ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading visible jobs...</p>
      ) : filteredJobs.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No active jobs are currently targeted to your college.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredJobs.map((job) => {
            const isOwnCollegeJob =
              user?.collegeId !== null && job.collegeId === user?.collegeId
            return (
              <article
                key={job.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">{job.title}</h2>
                      <p className="text-sm font-semibold text-blue-700">{job.company}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {job.targetCollegeIds.length > 0
                        ? 'Targeted'
                        : job.collegeId === null
                          ? 'Global'
                          : 'College'}
                    </span>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div>
                      <dt className="font-semibold text-slate-500">Location</dt>
                      <dd>{job.location || '—'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Deadline</dt>
                      <dd>{formatJobDate(job.deadline)}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Salary</dt>
                      <dd>{formatJobSalary(job.salary, job.salaryCurrency)}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Branches / Years</dt>
                      <dd>
                        {job.requiredBranches.join(', ') || 'All'} ·{' '}
                        {job.graduationYears.join(', ') || 'All'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/jobs/${job.id}`)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    disabled={busyId === job.id}
                    onClick={() => void handleAnnounce(job)}
                    className="rounded-lg bg-blue-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    {busyId === job.id ? 'Announcing...' : 'Share / Announce to Students'}
                  </button>
                  {isOwnCollegeJob && (
                    <button
                      type="button"
                      onClick={() => navigate(`/jobs/${job.id}/applicants`)}
                      className="rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      View Applicants
                    </button>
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
