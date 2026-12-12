
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const API_BASE_URL = 'http://localhost:8000/api/jobs'

type ApiJob = {
  id: number
  title: string
  description: string
  category: string
  employment_type: string
  work_mode: string
  location: string
  required_skills: string[]
  company_name: string | null
  degree: string | null
  branches: string[] | null
  graduation_years: string[] | null
  cgpa: string | number | null
  backlogs: string | null
  experience: string | null
  target_colleges: string[] | null
  visibility: string
  salary_min: string | number | null
  salary_max: string | number | null
  currency: string
  application_deadline: string
  company_id: number
  recruiter_id: number
  status: string
  created_at: string
  updated_at: string
  recruitmentStages?: string[]
  contactInformation?: string
}

type NavigationState = {
  job?: { id?: number | string }
  jobId?: number | string
}

function toField(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return ''
  }

  if (Array.isArray(value)) {
    return value.join(', ')
  }

  return String(value)
}

function toList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }

  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean)
  }

  return []
}

function formatDate(value: unknown): string {
  const date = toField(value)

  if (!date) return 'Not specified'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return date
  }

  return parsedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function formatSalary(job: ApiJob): string {
  if (job.salary_min === null && job.salary_max === null) {
    return 'Not disclosed'
  }

  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: job.currency || 'INR',
    maximumFractionDigits: 0,
  })

  const min =
    job.salary_min !== null
      ? formatter.format(Number(job.salary_min))
      : null

  const max =
    job.salary_max !== null
      ? formatter.format(Number(job.salary_max))
      : null

  if (min && max && min === max) return min
  if (min && max) return `${min} - ${max}`
  if (min) return `From ${min}`

  return `Up to ${max}`
}

function JobDetails() {
  const navigate = useNavigate()
  const location = useLocation()

  const navigationState = location.state as NavigationState | null

  const jobId =
    navigationState?.jobId || navigationState?.job?.id

  const [job, setJob] = useState<ApiJob | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(false)

  // FETCH JOB DETAILS FROM DATABASE
  useEffect(() => {
    if (!jobId) {
      setError('No job selected. Please select a job from the job list.')
      setLoading(false)
      return
    }

    const fetchJobDetails = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(
          `${API_BASE_URL}/dashboard/${jobId}`
        )

        const responseData = await response.json().catch(() => null)

        if (!response.ok) {
          throw new Error(
            responseData?.detail || 'Unable to fetch job details.'
          )
        }

        setJob(responseData as ApiJob)
      } catch (err) {
        console.error('Unable to load job details:', err)

        setError(
          err instanceof Error
            ? err.message
            : 'Something went wrong while loading job details.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchJobDetails()
  }, [jobId])

  const jobStatus = toField(job?.status).toUpperCase() || 'DRAFT'

  const statusLabel =
    {
      OPEN: 'Open',
      DRAFT: 'Draft',
      CLOSED: 'Closed',
      EXPIRED: 'Expired',
      ARCHIVED: 'Archived',
    }[jobStatus] || jobStatus

  const statusStyle =
    jobStatus === 'OPEN'
      ? 'bg-green-100 text-green-700'
      : jobStatus === 'DRAFT'
        ? 'bg-yellow-100 text-yellow-700'
        : 'bg-red-100 text-red-700'

  const skills = toList(job?.required_skills)
  const branches = toList(job?.branches)
  const graduationYears = toList(job?.graduation_years)
  const targetColleges = toList(job?.target_colleges)
  const recruitmentStages = toList(job?.recruitmentStages)

  const companyName =
    toField(job?.company_name) || 'Company not specified'

  const salaryDisplay = job ? formatSalary(job) : 'Not disclosed'

  const detailItem = (label: string, value: string) => (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-800">
        {value || 'Not specified'}
      </p>
    </div>
  )

  // CLOSE OR REOPEN JOB
  const handleStatusChange = async () => {
    if (!job) return

    const isOpen = jobStatus === 'OPEN'

    if (!isOpen && jobStatus !== 'CLOSED') {
      alert('Only open or closed jobs can be changed.')
      return
    }

    const action = isOpen ? 'close' : 'reopen'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this job?`
    )

    if (!confirmed) return

    try {
      setUpdatingStatus(true)

      const response = await fetch(
        `${API_BASE_URL}/${job.id}/${action}`,
        { method: 'POST' }
      )

      const responseData = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          responseData?.detail || `Unable to ${action} job.`
        )
      }

      setJob(responseData as ApiJob)

      alert(
        isOpen
          ? 'Job closed successfully!'
          : 'Job reopened successfully!'
      )
    } catch (err) {
      console.error('Unable to update job status:', err)

      alert(
        err instanceof Error
          ? err.message
          : 'Unable to update job status. Please try again.'
      )
    } finally {
      setUpdatingStatus(false)
    }
  }

  // LOADING
  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50">
        <p className="text-lg font-semibold text-slate-600">
          Loading job details...
        </p>
      </div>
    )
  }

  // ERROR
  if (error || !job) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800">
            Job Not Found
          </h1>

          <p className="mt-3 text-slate-500">
            {error || 'The selected job could not be found.'}
          </p>

          <button
            onClick={() => navigate('/jobs/list')}
            className="mt-6 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Back to Job List
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">

        {/* PAGE HEADER */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium text-blue-600">
              Job Management / Job Details
            </p>

            <h1 className="text-3xl font-bold text-slate-800">
              {job.title || 'Untitled Job'}
            </h1>

            <p className="mt-2 text-slate-500">{companyName}</p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-bold ${statusStyle}`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">

          {/* MAIN INFORMATION */}
          <div className="space-y-6 lg:col-span-2">

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold text-slate-800">
                Job Information
              </h2>

              <div className="grid gap-6 sm:grid-cols-2">
                {detailItem('Company Name', companyName)}
                {detailItem('Category', toField(job.category))}
                {detailItem('Employment Type', toField(job.employment_type))}
                {detailItem('Work Mode', toField(job.work_mode))}
                {detailItem('Location', toField(job.location))}
                {detailItem('Salary', salaryDisplay)}
                {detailItem('Experience', toField(job.experience))}
                {detailItem(
                  'Application Deadline',
                  formatDate(job.application_deadline)
                )}
              </div>
            </section>

            {/* DESCRIPTION */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-800">
                Job Description
              </h2>

              <p className="whitespace-pre-wrap leading-7 text-slate-600">
                {job.description || 'No description provided.'}
              </p>
            </section>

            {/* SKILLS */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-800">
                Required Skills
              </h2>

              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <span
                      key={`${skill}-${index}`}
                      className="rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">
                  No specific skills mentioned.
                </p>
              )}
            </section>

            {/* ELIGIBILITY */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold text-slate-800">
                Eligibility Criteria
              </h2>

              <div className="grid gap-6 sm:grid-cols-2">
                {detailItem('Degree', toField(job.degree))}
                {detailItem(
                  'Graduation Years',
                  graduationYears.join(', ')
                )}
                {detailItem('Minimum CGPA', toField(job.cgpa))}
                {detailItem('Backlog Criteria', toField(job.backlogs))}
              </div>

              <div className="mt-6">
                <p className="mb-3 text-sm text-slate-500">
                  Eligible Branches
                </p>

                {branches.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {branches.map((branch, index) => (
                      <span
                        key={`${branch}-${index}`}
                        className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700"
                      >
                        {branch}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500">
                    No branches specified.
                  </p>
                )}
              </div>
            </section>

            {/* RECRUITMENT STAGES */}
            {recruitmentStages.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-xl font-bold text-slate-800">
                  Recruitment Stages
                </h2>

                <ol className="list-inside list-decimal space-y-2 text-slate-600">
                  {recruitmentStages.map((stage, index) => (
                    <li key={`${stage}-${index}`}>{stage}</li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          {/* SIDEBAR */}
          <aside className="space-y-6">

            {/* ACTIONS */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-800">
                Job Actions
              </h2>

              <div className="space-y-3">

                {/* EDIT - DRAFT AND OPEN */}
                <button
                  disabled={!['DRAFT', 'OPEN'].includes(jobStatus)}
                  onClick={() =>
                    navigate('/jobs/edit', {
                      state: { jobId: job.id },
                    })
                  }
                  className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  Edit Job
                </button>

                {!['DRAFT', 'OPEN'].includes(jobStatus) && (
                  <p className="text-xs text-slate-500">
                    Only draft and open jobs can be edited.
                  </p>
                )}

                {/* CLOSE / REOPEN */}
                {(jobStatus === 'OPEN' || jobStatus === 'CLOSED') && (
                  <button
                    disabled={updatingStatus}
                    onClick={handleStatusChange}
                    className={`w-full rounded-lg border px-4 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                      jobStatus === 'OPEN'
                        ? 'border-red-300 text-red-600 hover:bg-red-50'
                        : 'border-green-300 text-green-600 hover:bg-green-50'
                    }`}
                  >
                    {updatingStatus
                      ? 'Updating...'
                      : jobStatus === 'OPEN'
                        ? 'Close Job'
                        : 'Reopen Job'}
                  </button>
                )}

                <button
                  onClick={() =>
                    navigate('/jobs/applicants', {
                      state: { jobId: job.id },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View Applicants
                </button>

                <button
                  onClick={() => navigate('/jobs/list')}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Back to Job List
                </button>
              </div>
            </section>

            {/* COLLEGES */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-800">
                Target Colleges
              </h2>

              {targetColleges.length > 0 ? (
                <ul className="space-y-3">
                  {targetColleges.map((college, index) => (
                    <li
                      key={`${college}-${index}`}
                      className="rounded-lg bg-slate-50 p-3 text-sm font-medium text-slate-700"
                    >
                      {college}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  No specific target colleges.
                </p>
              )}
            </section>

            {/* CONTACT */}
            {toField(job.contactInformation) && (
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-3 text-lg font-bold text-slate-800">
                  Contact Information
                </h2>

                <p className="break-words text-sm text-slate-600">
                  {toField(job.contactInformation)}
                </p>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}

export default JobDetails
