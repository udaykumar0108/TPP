import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  getJob,
  publishJob,
  updateJob,
  type JobRecord,
  type JobWritePayload,
} from '../../../services/jobsApi'
import {
  JobFormEditor,
  jobRecordToFormState,
} from '../components/JobFormEditor'

export default function EditJob() {
  const { jobId: routeJobId } = useParams<{ jobId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { jobId?: number | string; job?: { id?: number | string } } | null
  const jobId = routeJobId ?? state?.jobId ?? state?.job?.id

  const [job, setJob] = useState<JobRecord | null>(null)
  const [loading, setLoading] = useState(Boolean(jobId))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(jobId ? '' : 'No job ID was provided.')

  useEffect(() => {
    if (!jobId) return
    let active = true
    getJob(jobId)
      .then((record) => {
        if (active) setJob(record)
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load job.')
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

  const handleSubmit = async (payload: JobWritePayload, intent: 'Draft' | 'Active') => {
    setSubmitting(true)
    setError('')
    try {
      const updated = await updateJob(job.id, {
        ...payload,
        status: job.status === 'Expired' ? 'Closed' : job.status,
      })
      if (intent === 'Active' && updated.status === 'Draft') {
        const published = await publishJob(updated.id)
        navigate(`/jobs/${published.id}/published`, { state: { job: published } })
        return
      }
      navigate(`/jobs/${updated.id}`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update job.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <JobFormEditor
      heading={`Edit Job: ${job.title}`}
      subheading="Update job details, eligibility rules, or target colleges."
      initialState={jobRecordToFormState(job)}
      currentStatus={job.status}
      submitting={submitting}
      error={error}
      onCancel={() => navigate(`/jobs/${job.id}`)}
      onSubmit={(payload, intent) => void handleSubmit(payload, intent)}
    />
  )
}
