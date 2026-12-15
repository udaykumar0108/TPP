import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../../auth/useAuth'
import {
  closeJob,
  deleteJob,
  formatJobDate,
  formatJobSalary,
  formatJobStatusLabel,
  getJob,
  jobStatusBadgeClass,
  publishJob,
  reopenJob,
  type JobRecord,
} from '../../../services/jobsApi'

export default function JobDetails() {
  const { user } = useAuth()
  const { jobId: routeJobId } = useParams<{ jobId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { jobId?: number | string; job?: { id?: number | string } } | null
  const jobId = routeJobId ?? state?.jobId ?? state?.job?.id

  const [job, setJob] = useState<JobRecord | null>(null)
  const [loading, setLoading] = useState(Boolean(jobId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(jobId ? '' : 'No job ID was provided.')

  useEffect(() => {
    if (!jobId) return
    let active = true
    getJob(jobId)
      .then((record) => {
        if (active) setJob(record)
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load job details.')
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
          onClick={() => navigate('/jobs/list')}
          className="mt-4 rounded-xl bg-blue-950 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Job List
        </button>
      </div>
    )
  }

  const canManage =
    user?.role === 'HR'
      ? job.collegeId === null
      : user?.role === 'TPO' && user.collegeId !== null && job.collegeId === user.collegeId

  const handleTransition = async (action: 'publish' | 'close' | 'reopen') => {
    setBusy(true)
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
      setJob(updated)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update job status.')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this job? Jobs with applications cannot be deleted.')) return
    setBusy(true)
    setError('')
    try {
      await deleteJob(job.id)
      navigate('/jobs/list')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to delete job.')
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
              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${jobStatusBadgeClass(job.status)}`}
            >
              {formatJobStatusLabel(job.status)}
            </span>
          </div>
          <p className="mt-1 text-sm font-semibold text-blue-700">{job.company}</p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/jobs/list')}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to Job List
        </button>
      </header>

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
            <dt className="font-semibold text-slate-500">Category</dt>
            <dd className="mt-1 text-slate-900">{job.category || '—'}</dd>
          </div>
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
            <dt className="font-semibold text-slate-500">Application Deadline</dt>
            <dd className="mt-1 text-slate-900">{formatJobDate(job.deadline)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Recruitment</dt>
            <dd className="mt-1 text-slate-900">
              {job.recruitmentType}
              {job.isWalkIn ? ' · Walk-in' : ''}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Degree</dt>
            <dd className="mt-1 text-slate-900">{job.degree || 'Any'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Eligible Branches</dt>
            <dd className="mt-1 text-slate-900">
              {job.requiredBranches.length > 0 ? job.requiredBranches.join(', ') : 'All branches'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Graduation Years</dt>
            <dd className="mt-1 text-slate-900">
              {job.graduationYears.length > 0 ? job.graduationYears.join(', ') : 'All years'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Min CGPA / Max Backlogs</dt>
            <dd className="mt-1 text-slate-900">
              {job.minCgpa ?? 'No min CGPA'} /{' '}
              {job.maxBacklogs !== null ? `${job.maxBacklogs} max backlogs` : 'No backlog cap'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Experience</dt>
            <dd className="mt-1 text-slate-900">
              {job.experienceLevel}
              {job.minExperienceYears !== null || job.maxExperienceYears !== null
                ? ` (${job.minExperienceYears ?? 0}–${job.maxExperienceYears ?? '∞'} yrs)`
                : ''}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Visibility</dt>
            <dd className="mt-1 text-slate-900">
              {job.targetCollegeIds.length > 0
                ? `Restricted (${job.targetCollegeIds.length} target college(s))`
                : 'Public'}
            </dd>
          </div>
          {job.requiredSkills.length > 0 && (
            <div className="sm:col-span-2 md:col-span-3">
              <dt className="font-semibold text-slate-500">Required Skills</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {job.requiredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800"
                  >
                    {skill}
                  </span>
                ))}
              </dd>
            </div>
          )}
          {job.recruitmentStages.length > 0 && (
            <div className="sm:col-span-2 md:col-span-3">
              <dt className="font-semibold text-slate-500">Recruitment Stages</dt>
              <dd className="mt-1 text-slate-900">{job.recruitmentStages.join(' → ')}</dd>
            </div>
          )}
          {job.contactInformation && (
            <div className="sm:col-span-2 md:col-span-3">
              <dt className="font-semibold text-slate-500">Contact Information</dt>
              <dd className="mt-1 text-slate-900">{job.contactInformation}</dd>
            </div>
          )}
        </dl>

        {job.eligibility && (
          <div>
            <h2 className="text-sm font-bold text-slate-900">Eligibility Notes</h2>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{job.eligibility}</p>
          </div>
        )}

        <div>
          <h2 className="text-sm font-bold text-slate-900">Job Description</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{job.description}</p>
        </div>

        {canManage && (
          <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={() => navigate(`/jobs/${job.id}/edit`)}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
            >
              Edit Job
            </button>
            {job.status === 'Draft' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleTransition('publish')}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                Publish Job
              </button>
            )}
            {job.status === 'Active' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleTransition('close')}
                className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                Close Job
              </button>
            )}
            {(job.status === 'Closed' || job.status === 'Expired') && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleTransition('reopen')}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                Reopen Job
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(`/jobs/${job.id}/applicants`)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Applicants
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDelete()}
              className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
