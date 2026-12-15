import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  formatJobDate,
  formatJobSalary,
  getJob,
  type JobRecord,
} from '../../../services/jobsApi'

export default function PublishConfirmation() {
  const { jobId: routeJobId } = useParams<{ jobId: string }>()
  const location = useLocation()
  const state = location.state as { job?: JobRecord } | null
  const [job, setJob] = useState<JobRecord | null>(state?.job ?? null)
  const [loading, setLoading] = useState(!state?.job && Boolean(routeJobId))

  useEffect(() => {
    if (state?.job || !routeJobId) return
    let active = true
    getJob(routeJobId)
      .then((record) => {
        if (active) setJob(record)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [routeJobId, state?.job])

  if (loading) {
    return <p className="rounded-xl bg-white p-6 text-sm text-slate-600">Loading confirmation...</p>
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">No Published Job Found</h1>
        <p className="mt-2 text-sm text-slate-600">Please create and publish a job first.</p>
        <Link
          to="/jobs/create"
          className="mt-6 inline-block rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Create Job
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl font-bold text-emerald-700">
        ✓
      </div>
      <h1 className="text-2xl font-bold text-slate-900">Job Published Successfully!</h1>
      <p className="mt-2 text-sm text-slate-600">
        Eligible students can now discover and apply to this opening.
      </p>

      <dl className="mt-6 space-y-3 rounded-xl bg-slate-50 p-5 text-left text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Company</dt>
          <dd className="font-semibold text-slate-900">{job.company}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Job Title</dt>
          <dd className="font-semibold text-slate-900">{job.title}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Location</dt>
          <dd className="font-semibold text-slate-900">{job.location || '—'}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Salary</dt>
          <dd className="font-semibold text-slate-900">
            {formatJobSalary(job.salary, job.salaryCurrency)}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Deadline</dt>
          <dd className="font-semibold text-slate-900">{formatJobDate(job.deadline)}</dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to={`/jobs/${job.id}`}
          className="rounded-xl bg-blue-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          View Job Details
        </Link>
        <Link
          to="/jobs/list"
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to Job List
        </Link>
        <Link
          to="/jobs/create"
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Create Another
        </Link>
      </div>
    </div>
  )
}
