
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

type SavedJob = {
  id: string
  [key: string]: unknown
}

type NavigationState = {
  job?: { id?: string }
  jobId?: string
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
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  return []
}

function formatDate(value: unknown): string {
  const date = toField(value)

  if (!date) return 'Not specified'

  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [year, month, day] = date.split('-')
    return `${day}-${month}-${year}`
  }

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

function getSavedJob(jobId?: string): SavedJob | null {
  if (!jobId) return null

  try {
    const storedData = localStorage.getItem('tpp_jobs')

    if (!storedData) return null

    const savedJobs: SavedJob[] = JSON.parse(storedData)

    if (!Array.isArray(savedJobs)) return null

    return savedJobs.find((item) => item.id === jobId) || null
  } catch (error) {
    console.error('Unable to load job details:', error)
    return null
  }
}

function JobDetails() {
  const navigate = useNavigate()
  const location = useLocation()

  const navigationState =
    location.state as NavigationState | null

  const jobId =
    navigationState?.jobId || navigationState?.job?.id

  const [job, setJob] = useState<SavedJob | null>(() =>
    getSavedJob(jobId)
  )

  const jobStatus = toField(job?.status).toUpperCase() || 'DRAFT'

  const statusLabel = {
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

  const skills = toList(job?.skills)
  const branches = toList(job?.branches)
  const targetColleges = toList(job?.targetColleges)
  const recruitmentStages = toList(job?.recruitmentStages)

  const companyName =
    toField(job?.companyName) ||
    toField(job?.company) ||
    'Company not specified'

  const salaryValue = toField(job?.salary)
  const currency = toField(job?.currency)

  const salaryDisplay = salaryValue
    ? /^[₹$€£]/.test(salaryValue)
      ? salaryValue
      : `${currency === 'INR' ? '₹' : currency ? `${currency} ` : ''}${salaryValue}`
    : 'Not disclosed'

  const detailItem = (label: string, value: string) => (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-800">
        {value || 'Not specified'}
      </p>
    </div>
  )

  // Update job status in localStorage.
  const handleStatusChange = () => {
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
      const storedData = localStorage.getItem('tpp_jobs')
      const savedJobs: SavedJob[] = storedData
        ? JSON.parse(storedData)
        : []

      const newStatus = isOpen ? 'CLOSED' : 'OPEN'

      const updatedJobs = savedJobs.map((savedJob) =>
        savedJob.id === job.id
          ? { ...savedJob, status: newStatus }
          : savedJob
      )

      localStorage.setItem(
        'tpp_jobs',
        JSON.stringify(updatedJobs)
      )

      setJob({
        ...job,
        status: newStatus,
      })

      alert(
        isOpen
          ? 'Job closed successfully!'
          : 'Job reopened successfully!'
      )
    } catch (error) {
      console.error('Unable to update job status:', error)
      alert('Unable to update job status. Please try again.')
    }
  }

  // Job not found or no selected job.
  if (!job) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800">
            Job Not Found
          </h1>

          <p className="mt-3 text-slate-500">
            The selected job could not be found. Please return to
            the job list and select a job again.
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

        {/* Page Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium text-blue-600">
              Job Management / Job Details
            </p>

            <h1 className="text-3xl font-bold text-slate-800">
              {toField(job.title) || 'Untitled Job'}
            </h1>

            <p className="mt-2 text-slate-500">
              {companyName}
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-bold ${statusStyle}`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">

          {/* Main Job Information */}
          <div className="space-y-6 lg:col-span-2">

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold text-slate-800">
                Job Information
              </h2>

              <div className="grid gap-6 sm:grid-cols-2">
                {detailItem(
                  'Company Name',
                  companyName
                )}

                {detailItem(
                  'Category',
                  toField(job.category)
                )}

                {detailItem(
                  'Employment Type',
                  toField(job.employmentType)
                )}

                {detailItem(
                  'Work Mode',
                  toField(job.workMode)
                )}

                {detailItem(
                  'Location',
                  toField(job.location)
                )}

                {detailItem(
                  'Salary',
                  salaryDisplay
                )}

                {detailItem(
                  'Experience',
                  toField(job.experience)
                )}

                {detailItem(
                  'Application Deadline',
                  formatDate(job.deadline)
                )}
              </div>
            </section>

            {/* Job Description */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-800">
                Job Description
              </h2>

              <p className="whitespace-pre-wrap leading-7 text-slate-600">
                {toField(job.description) || 'No description provided.'}
              </p>
            </section>

            {/* Required Skills */}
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

            {/* Eligibility Criteria */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold text-slate-800">
                Eligibility Criteria
              </h2>

              <div className="grid gap-6 sm:grid-cols-2">
                {detailItem(
                  'Degree',
                  toField(job.degree)
                )}

                {detailItem(
                  'Graduation Years',
                  toField(job.graduationYears)
                )}

                {detailItem(
                  'Minimum CGPA',
                  toField(job.cgpa)
                )}

                {detailItem(
                  'Backlog Criteria',
                  toField(job.backlogs)
                )}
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

            {/* Recruitment Stages */}
            {recruitmentStages.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-xl font-bold text-slate-800">
                  Recruitment Stages
                </h2>

                <ol className="list-inside list-decimal space-y-2 text-slate-600">
                  {recruitmentStages.map((stage, index) => (
                    <li key={`${stage}-${index}`}>
                      {stage}
                    </li>
                  ))}
                </ol>
              </section>
            )}

          </div>

          {/* Sidebar */}
          <aside className="space-y-6">

            {/* Job Actions */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-800">
                Job Actions
              </h2>

              <div className="space-y-3">

                <button
                  onClick={() =>
                    navigate('/jobs/edit', {
                      state: { jobId: job.id },
                    })
                  }
                  className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
                >
                  Edit Job
                </button>

                {(jobStatus === 'OPEN' || jobStatus === 'CLOSED') && (
                  <button
                    onClick={handleStatusChange}
                    className={`w-full rounded-lg border px-4 py-3 font-semibold ${
                      jobStatus === 'OPEN'
                        ? 'border-red-300 text-red-600 hover:bg-red-50'
                        : 'border-green-300 text-green-600 hover:bg-green-50'
                    }`}
                  >
                    {jobStatus === 'OPEN' ? 'Close Job' : 'Reopen Job'}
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

            {/* Target Colleges */}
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

            {/* Contact Information */}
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
