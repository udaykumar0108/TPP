import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  applyToJob,
  formatJobDate,
  formatJobSalary,
  formatJobStatusLabel,
  getJob,
  jobStatusBadgeClass,
  listMyApplications,
  listSavedOpportunities,
  removeSavedOpportunity,
  saveOpportunity,
  type JobRecord,
  type SavedOpportunity,
  type StudentApplication,
} from '../../../services/jobsApi'

export default function StudentJobDetails() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()

  const [job, setJob] = useState<JobRecord | null>(null)
  const [savedItem, setSavedItem] = useState<SavedOpportunity | null>(null)
  const [application, setApplication] = useState<StudentApplication | null>(null)
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10))
  const [loading, setLoading] = useState(Boolean(jobId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(jobId ? '' : 'No job ID was provided.')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!jobId) return
    let active = true
    Promise.all([getJob(jobId), listSavedOpportunities(), listMyApplications()])
      .then(([jobRecord, savedItems, appItems]) => {
        if (!active) return
        setJob(jobRecord)
        setSavedItem(savedItems.find((item) => item.jobId === jobRecord.id) ?? null)
        setApplication(appItems.find((item) => item.jobId === jobRecord.id) ?? null)
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to load job details.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [jobId])

  if (loading) {
    return <p className="rounded-xl bg-white p-6 text-sm text-slate-600">Loading job details...</p>
  }

  if (!job) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-rose-700">{error || 'Job not found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/student/jobs')}
          className="mt-4 rounded-xl bg-blue-950 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Job Discovery
        </button>
      </div>
    )
  }

  const deadlinePassed = Boolean(job.deadline && job.deadline < todayIso)
  const isApplicable = job.status === 'Active' && !deadlinePassed && !application

  const handleToggleSave = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (savedItem) {
        await removeSavedOpportunity(savedItem.id)
        setSavedItem(null)
        setNotice('Removed from saved opportunities.')
      } else {
        const created = await saveOpportunity(job.id)
        setSavedItem(created)
        setNotice('Saved this opportunity.')
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update saved job.')
    } finally {
      setBusy(false)
    }
  }

  const handleApply = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const created = await applyToJob(job.id)
      setApplication(created)
      setNotice('Your application has been submitted.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to submit application.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${jobStatusBadgeClass(job.status)}`}
            >
              {formatJobStatusLabel(job.status)}
            </span>
          </div>
          <p className="mt-1 text-sm font-semibold text-blue-700">{job.company}</p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/student/jobs')}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to Discovery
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

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        <dl className="grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2 md:grid-cols-3">
          <div>
            <dt className="font-semibold text-slate-500">Location</dt>
            <dd className="mt-1 text-slate-900">{job.location || '—'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Employment &amp; Mode</dt>
            <dd className="mt-1 text-slate-900">
              {[job.jobType, job.workMode].filter(Boolean).join(' · ') || '—'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Salary</dt>
            <dd className="mt-1 text-slate-900">
              {formatJobSalary(job.salary, job.salaryCurrency)}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Deadline</dt>
            <dd className="mt-1 text-slate-900">{formatJobDate(job.deadline)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Degree &amp; Branches</dt>
            <dd className="mt-1 text-slate-900">
              {[job.degree, job.requiredBranches.join(', ')].filter(Boolean).join(' · ') || 'Open'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Graduation Years</dt>
            <dd className="mt-1 text-slate-900">
              {job.graduationYears.join(', ') || 'All years'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Min CGPA / Max Backlogs</dt>
            <dd className="mt-1 text-slate-900">
              {job.minCgpa ?? 'No min'} /{' '}
              {job.maxBacklogs !== null ? `${job.maxBacklogs} max` : 'No cap'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Experience</dt>
            <dd className="mt-1 text-slate-900">{job.experienceLevel}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Drive Type</dt>
            <dd className="mt-1 text-slate-900">
              {job.recruitmentType}
              {job.isWalkIn ? ' · Walk-in' : ''}
            </dd>
          </div>
        </dl>

        {job.requiredSkills.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-slate-900">Required Skills</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {job.requiredSkills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {job.eligibility && (
          <div>
            <h2 className="text-sm font-bold text-slate-900">Eligibility Criteria</h2>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{job.eligibility}</p>
          </div>
        )}

        <div>
          <h2 className="text-sm font-bold text-slate-900">Job Description</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{job.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleToggleSave()}
            className="rounded-xl border border-blue-300 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
          >
            {savedItem ? 'Remove Saved' : 'Save Opportunity'}
          </button>

          {application ? (
            <span className="rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">
              Application Status: {application.status}
            </span>
          ) : isApplicable && job.applicationUrl ? (
            <a
              href={job.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-blue-950 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Apply Externally
            </a>
          ) : (
            isApplicable && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleApply()}
                className="rounded-xl bg-blue-950 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {busy ? 'Submitting...' : 'Apply Now'}
              </button>
            )
          )}
        </div>
      </div>
    </section>
  )
}
