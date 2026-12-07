
import { useLocation, useNavigate } from 'react-router-dom'

type Job = {
  id: string
  companyName?: string
  company?: string
  title?: string
  location?: string
  employmentType?: string
  status?: string
  [key: string]: unknown
}

function getSavedJob(jobId: string | undefined): Job | null {
  if (!jobId) return null

  try {
    const savedJobs = JSON.parse(
      localStorage.getItem('tpp_jobs') || '[]',
    ) as Job[]

    return savedJobs.find((job) => job.id === jobId) || null
  } catch {
    return null
  }
}

function JobApplicants() {
  const location = useLocation()
  const navigate = useNavigate()

  const navigationState = location.state as
    | { jobId?: string; job?: Job }
    | null

  const jobId = navigationState?.jobId || navigationState?.job?.id

  const job = getSavedJob(jobId)

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800">
            Job Not Found
          </h1>

          <p className="mt-2 text-slate-500">
            Please select a job from the Job List to view its applicants.
          </p>

          <button
            onClick={() => navigate('/jobs/list')}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Back to Job List
          </button>
        </div>
      </div>
    )
  }

  const companyName =
    job.companyName || job.company || 'Company not specified'

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">

        {/* Page Header */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-blue-600">
            Job Management / Applicants
          </p>

          <h1 className="text-3xl font-bold text-slate-800">
            Job Applicants
          </h1>

          <p className="mt-2 text-slate-500">
            Review and manage candidates who applied for this job.
          </p>
        </div>

        {/* Job Summary */}
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {job.title || 'Untitled Job'}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {companyName} · {job.location || 'Location not specified'}
              </p>

              {job.employmentType && (
                <p className="mt-2 text-sm text-slate-500">
                  {job.employmentType}
                </p>
              )}
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {job.status || 'Unknown Status'}
            </span>
          </div>

          {/* Applicant Statistics */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Total Applicants
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-800">
                0
              </p>
            </div>

            <div className="rounded-lg bg-green-50 p-4">
              <p className="text-sm text-slate-500">
                Shortlisted
              </p>
              <p className="mt-1 text-2xl font-bold text-green-600">
                0
              </p>
            </div>

            <div className="rounded-lg bg-blue-50 p-4">
              <p className="text-sm text-slate-500">
                Under Review
              </p>
              <p className="mt-1 text-2xl font-bold text-blue-600">
                0
              </p>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            disabled
            placeholder="Applicant search will be available when applications are connected."
            className="flex-1 cursor-not-allowed rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-slate-500 outline-none"
          />

          <select
            disabled
            className="cursor-not-allowed rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-slate-500"
            defaultValue="All"
          >
            <option value="All">All Statuses</option>
          </select>
        </div>

        {/* Empty Applicants State */}
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-8 w-8 text-slate-400"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19.128a9.38 9.38 0 0 0 3.75-.752M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.003A9.38 9.38 0 0 1 12 19.5a9.38 9.38 0 0 1-2.214-.265m0 0a9.38 9.38 0 0 1-3.75-.752m3.75.752v-.003c0-1.113.285-2.16.786-3.07m0 0a4.5 4.5 0 1 0-7.072 0m7.072 0a4.5 4.5 0 0 1-7.072 0M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z"
              />
            </svg>
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-800">
            No Applicants Yet
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            There are currently no applications for this job.
            Once students apply, their profiles and application
            details will appear here.
          </p>

          <button
            onClick={() => navigate('/jobs/list')}
            className="mt-6 rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Back to Job List
          </button>
        </div>

      </div>
    </div>
  )
}

export default JobApplicants
