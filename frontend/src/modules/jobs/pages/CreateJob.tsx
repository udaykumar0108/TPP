import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/useAuth'
import { apiFetch } from '../../../services/api'
import { createJob, publishJob, type JobWritePayload } from '../../../services/jobsApi'
import {
  EMPTY_JOB_FORM,
  JobFormEditor,
  type JobFormState,
} from '../components/JobFormEditor'

export default function CreateJob() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [initialState, setInitialState] = useState<JobFormState>(EMPTY_JOB_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (user?.role === 'HR') {
      apiFetch<{ company_name?: string }>('/api/hr/company/')
        .then((company) => {
          if (active && company.company_name) {
            setInitialState((current) => ({ ...current, company: company.company_name! }))
          }
        })
        .catch(() => {
          // Allow manual company entry if lookup fails.
        })
    }
    return () => {
      active = false
    }
  }, [user?.role])

  const handleSubmit = async (payload: JobWritePayload, intent: 'Draft' | 'Active') => {
    setSubmitting(true)
    setError('')
    try {
      const created = await createJob(payload)
      if (intent === 'Active') {
        try {
          const published = await publishJob(created.id)
          navigate(`/jobs/${created.id}/published`, { state: { job: published } })
        } catch (failure) {
          setError(`Job #${created.id} was saved. Check its status in Job Management before retrying. ${failure instanceof Error ? failure.message : ''}`)
        }
      } else {
        navigate(`/jobs/${created.id}`)
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save job.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <JobFormEditor
      key={initialState.company || 'blank'}
      heading="Create Job Opening"
      subheading="Save a draft or publish immediately with full eligibility rules."
      initialState={initialState}
      submitting={submitting}
      error={error}
      onCancel={() => navigate('/jobs/list')}
      onSubmit={(payload, intent) => void handleSubmit(payload, intent)}
    />
  )
}
