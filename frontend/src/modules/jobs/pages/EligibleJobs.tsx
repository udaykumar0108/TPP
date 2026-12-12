
import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

type Job = {
  id: string
  companyName?: string
  company?: string
  title: string
  category?: string
  location?: string
  salary?: string
  currency?: string
  employmentType?: string
  workMode?: string
  branches?: string[] | string
  graduationYears?: string[] | string
  cgpa?: string
  deadline?: string
  skills?: string[] | string
  degree?: string[] | string
  status?: string
}

function getSavedJobs(): Job[] {
  try {
    const savedJobs = JSON.parse(localStorage.getItem('tpp_jobs') || '[]')
    return Array.isArray(savedJobs) ? savedJobs : []
  } catch {
    return []
  }
}

function toList(value?: string | string[]): string[] {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean)
  }
  return []
}

function EligibleJobs() {
  const navigate = useNavigate()
  const location = useLocation()

  const jobs = useMemo(
    () => getSavedJobs().filter((job) =>
      String(job.status || '').toUpperCase() === 'OPEN'
    ),
    [location.key]
  )

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">
            Eligible Jobs
          </h1>
          <p className="mt-2 text-slate-500">
            Explore published job opportunities and review their eligibility criteria.
          </p>
        </div>

        <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-5">
          <h2 className="font-bold text-blue-800">
            Job Opportunities
          </h2>
          <p className="mt-2 text-sm leading-6 text-blue-700">
            These jobs are published by HR. Review the required qualifications,
            branches and graduation years before applying. Final eligibility
            verification will be handled through the backend.
          </p>
        </div>

        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">
            Published Opportunities
          </h2>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
            {jobs.length} Jobs
          </span>
        </div>

        {jobs.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">
                      {job.title}
                    </h3>
                    <p className="mt-1 text-slate-500">
                      {job.companyName || job.company || 'Company'}
                    </p>
                  </div>

                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    Published
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500">Location</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {job.location || 'Not specified'}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Salary</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {job.salary
                        ? `${job.currency || 'INR'} ${job.salary}`
                        : 'Not disclosed'}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Employment Type</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {job.employmentType || 'Not specified'}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Work Mode</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {job.workMode || 'Not specified'}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Eligible Branches</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {toList(job.branches).join(', ') || 'All branches'}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Graduation Years</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {toList(job.graduationYears).join(', ') || 'Not specified'}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Minimum CGPA</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {job.cgpa || 'Not specified'}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Application Deadline</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {job.deadline || 'Not specified'}
                    </p>
                  </div>
                </div>

                {toList(job.skills).length > 0 && (
                  <div className="mt-5">
                    <p className="mb-2 text-sm font-semibold text-slate-700">
                      Required Skills
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {toList(job.skills).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={() =>
                    navigate('/jobs/student-details', { state: { job } })
                  }
                  className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
                >
                  View Job Details
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h3 className="font-semibold text-slate-700">
              No Published Jobs Available
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Jobs published by HR will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default EligibleJobs
