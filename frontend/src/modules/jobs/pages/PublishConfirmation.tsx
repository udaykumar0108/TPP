
import { Link, useLocation } from 'react-router-dom'

type Job = {
  id: string
  companyName?: string
  company?: string
  title: string
  description: string
  category: string
  employmentType: string
  workMode: string
  location: string
  salary: string
  currency: string
  skills: string
  degree: string
  branches: string
  graduationYears: string
  cgpa: string
  backlogs: string
  experience: string
  deadline: string
  targetColleges: string
  visibility: string
  recruitmentStages: string
  contactInformation: string
  status: 'DRAFT' | 'OPEN'
  publishedDate?: string
}

function PublishConfirmation() {
  const location = useLocation()

  const navigationState = location.state as { job?: Job } | null
  let savedJob: Job | null = navigationState?.job ?? null

  if (!savedJob) {
    try {
      const jobs: Job[] = JSON.parse(
        localStorage.getItem('tpp_jobs') || '[]'
      )

      savedJob = jobs.length > 0 ? jobs[jobs.length - 1] : null
    } catch {
      savedJob = null
    }
  }

  if (!savedJob) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800">
            No Published Job Found
          </h1>

          <p className="mt-3 text-slate-500">
            Please create and publish a job first.
          </p>

          <Link
            to="/jobs/create"
            className="mt-6 inline-block rounded-lg bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800"
          >
            Create Job
          </Link>
        </div>
      </div>
    )
  }

  const publishedDate = savedJob.publishedDate
    ? new Date(savedJob.publishedDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : 'Not available'

  const companyName =
    savedJob.companyName || savedJob.company || 'Not specified'

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">

        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
          <span className="text-4xl font-bold text-green-600">✓</span>
        </div>

        <h1 className="text-3xl font-bold text-slate-800">
          Job Published Successfully!
        </h1>

        <p className="mt-3 leading-7 text-slate-500">
          Your job posting has been published. Eligible students can discover
          this opportunity through the platform.
        </p>

        <div className="mt-8 rounded-xl bg-slate-50 p-5 text-left">
          <h2 className="mb-4 font-bold text-slate-800">
            Published Job Details
          </h2>

          <div className="space-y-3">

            <div>
              <p className="text-sm text-slate-500">Company Name</p>
              <p className="font-semibold text-slate-800">
                {companyName}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Job Title</p>
              <p className="font-semibold text-slate-800">
                {savedJob.title}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Location</p>
              <p className="font-semibold text-slate-800">
                {savedJob.location}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Employment Type</p>
              <p className="font-semibold text-slate-800">
                {savedJob.employmentType}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Published Date</p>
              <p className="font-semibold text-slate-800">
                {publishedDate}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Status</p>
              <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">
                {savedJob.status}
              </span>
            </div>

          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/jobs/list"
            className="flex-1 rounded-lg bg-purple-700 px-5 py-3 font-semibold text-white hover:bg-purple-800"
          >
            View Job List
          </Link>

          <Link
            to="/jobs/create"
            className="flex-1 rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
          >
            Create Another Job
          </Link>
        </div>

      </div>
    </div>
  )
}

export default PublishConfirmation
