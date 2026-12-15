import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  formatJobDate,
  formatJobStatusLabel,
  getJob,
  jobStatusBadgeClass,
  listJobApplicants,
  updateApplicationStatus,
  type JobApplicant,
  type JobRecord,
} from '../../../services/jobsApi'

const APPLICATION_STATUSES = [
  'Under Review',
  'Shortlisted',
  'Interview',
  'Offered',
  'Rejected',
]

export default function JobApplicants() {
  const { jobId: routeJobId } = useParams<{ jobId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { jobId?: number | string; job?: { id?: number | string } } | null
  const jobId = routeJobId ?? state?.jobId ?? state?.job?.id

  const [job, setJob] = useState<JobRecord | null>(null)
  const [applicants, setApplicants] = useState<JobApplicant[]>([])
  const [loading, setLoading] = useState(Boolean(jobId))
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [error, setError] = useState(jobId ? '' : 'No job ID was provided.')

  useEffect(() => {
    if (!jobId) return
    let active = true
    Promise.all([getJob(jobId), listJobApplicants(jobId)])
      .then(([jobRecord, applicantItems]) => {
        if (!active) return
        setJob(jobRecord)
        setApplicants(applicantItems)
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to load applicants.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [jobId])

  const handleStatusChange = async (applicant: JobApplicant, status: string) => {
    setUpdatingId(applicant.id)
    setError('')
    try {
      const updated = await updateApplicationStatus(applicant.id, status)
      setApplicants((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update application status.')
    } finally {
      setUpdatingId(null)
    }
  }

  if (loading) {
    return <p className="rounded-xl bg-white p-6 text-sm text-slate-600">Loading applicants...</p>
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

  const shortlistedCount = applicants.filter((item) =>
    ['Shortlisted', 'Interview'].includes(item.status),
  ).length
  const offeredCount = applicants.filter((item) =>
    ['Offered', 'Accepted'].includes(item.status),
  ).length

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job Applicants</h1>
          <p className="mt-1 text-sm text-slate-600">
            {job.title} · {job.company} · {job.location || 'Location not specified'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${jobStatusBadgeClass(job.status)}`}
          >
            {formatJobStatusLabel(job.status)}
          </span>
          <button
            type="button"
            onClick={() => navigate(`/jobs/${job.id}`)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Job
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

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total Applicants</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{applicants.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Shortlisted / Interview</p>
          <p className="mt-2 text-3xl font-bold text-blue-700">{shortlistedCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Offered / Accepted</p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{offeredCount}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {applicants.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No applications have been submitted for this job yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Department &amp; Year</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {applicants.map((applicant) => (
                  <tr key={applicant.id}>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{applicant.studentName}</p>
                      <p className="text-xs text-slate-500">{applicant.studentEmail}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {applicant.department} · {applicant.graduationYear}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {formatJobDate(applicant.appliedAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={applicant.status}
                        disabled={updatingId === applicant.id}
                        onChange={(e) => void handleStatusChange(applicant, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      >
                        <option value={applicant.status}>{applicant.status}</option>
                        {APPLICATION_STATUSES.filter((s) => s !== applicant.status).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
