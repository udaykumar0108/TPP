
import { useLocation, useNavigate } from 'react-router-dom'

type StudentJob = {
  id: string
  title?: string
  company?: string
  description?: string
  category?: string
  employmentType?: string
  type?: string
  workMode?: string
  location?: string
  salary?: string
  currency?: string
  skills?: string | string[]
  degree?: string
  branches?: string | string[]
  graduationYears?: string
  cgpa?: string
  backlogs?: string
  experience?: string
  deadline?: string
  targetColleges?: string | string[]
  visibility?: string
  recruitmentStages?: string | string[]
  contactInformation?: string
  status?: string
}

function formatDate(date?: string) {
  if (!date) return 'Not specified'

  // Discovery page already formats dates like 07 Dec 2026.
  if (/^\d{2} [A-Za-z]{3} \d{4}$/.test(date)) {
    return date
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [year, month, day] = date.split('-').map(Number)

    return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return date

  return parsedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function toList(value?: string | string[]) {
  if (!value) return []

  if (Array.isArray(value)) {
    return value.map((item) => item.trim()).filter(Boolean)
  }

  return value.split(',').map((item) => item.trim()).filter(Boolean)
}

function StudentJobDetails() {
  const navigate = useNavigate()
  const location = useLocation()

  const job = location.state?.job as StudentJob | undefined

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-3xl rounded-xl bg-white p-10 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800">
            Job Details Not Found
          </h1>

          <p className="mt-3 text-slate-500">
            Please go back to Discover Jobs and select a job.
          </p>

          <button
            onClick={() => navigate('/jobs/discover')}
            className="mt-6 rounded-lg bg-violet-700 px-6 py-3 font-semibold text-white hover:bg-violet-800"
          >
            Back to Discover Jobs
          </button>
        </div>
      </div>
    )
  }

  const skills = toList(job.skills)
  const branches = toList(job.branches)
  const targetColleges = toList(job.targetColleges)
  const recruitmentStages = toList(job.recruitmentStages)

  const detailItem = (label: string, value?: string) => (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-800">
        {value || 'Not specified'}
      </p>
    </div>
  )

  const tagList = (items: string[]) => (
    <div className="flex flex-wrap gap-2">
      {items.length > 0 ? (
        items.map((item, index) => (
          <span
            key={`${item}-${index}`}
            className="rounded-full bg-violet-50 px-3 py-2 text-sm font-medium text-violet-700"
          >
            {item}
          </span>
        ))
      ) : (
        <span className="text-sm text-slate-500">Not specified</span>
      )}
    </div>
  )

  // Salary is already formatted in StudentJobDiscovery.
  const salaryDisplay =
    job.salary && job.salary !== 'Not disclosed'
      ? job.salary
      : 'Not disclosed'

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => navigate('/jobs/discover')}
          className="mb-6 font-semibold text-violet-700 hover:underline"
        >
          ← Back to Discover Jobs
        </button>

        {/* Job Header */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-medium text-violet-700">
                Student Portal / Job Details
              </p>

              <h1 className="text-3xl font-bold text-slate-800">
                {job.title || 'Untitled Job'}
              </h1>

              <p className="mt-2 text-slate-500">
                {job.company || 'Company information not specified'}
              </p>
            </div>

            <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-bold text-green-700">
              {job.status || 'OPEN'}
            </span>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Job Information */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold text-slate-800">
                Job Information
              </h2>

              <div className="grid gap-6 sm:grid-cols-2">
                {detailItem('Job Category', job.category)}
                {detailItem(
                  'Employment Type',
                  job.employmentType || job.type,
                )}
                {detailItem('Work Mode', job.workMode)}
                {detailItem('Location', job.location)}
                {detailItem('Salary', salaryDisplay)}
                {detailItem('Experience', job.experience)}
                {detailItem(
                  'Application Deadline',
                  formatDate(job.deadline),
                )}
              </div>
            </section>

            {/* Job Description */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-800">
                Job Description
              </h2>

              <p className="whitespace-pre-line leading-7 text-slate-600">
                {job.description || 'No description provided.'}
              </p>
            </section>

            {/* Required Skills */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-800">
                Required Skills
              </h2>

              {tagList(skills)}
            </section>

            {/* Eligibility Criteria */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold text-slate-800">
                Eligibility Criteria
              </h2>

              <div className="grid gap-6 sm:grid-cols-2">
                {detailItem('Degree', job.degree)}
                {detailItem('Graduation Years', job.graduationYears)}
                {detailItem('Minimum CGPA', job.cgpa)}
                {detailItem('Backlog Criteria', job.backlogs)}
              </div>

              <div className="mt-6">
                <p className="mb-3 text-sm text-slate-500">
                  Eligible Branches
                </p>

                {tagList(branches)}
              </div>
            </section>

            {/* Recruitment Stages */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-800">
                Recruitment Stages
              </h2>

              {tagList(recruitmentStages)}
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {/* Application Information */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-800">
                Application Information
              </h2>

              {detailItem(
                'Application Deadline',
                formatDate(job.deadline),
              )}

              <div className="mt-5">
                {detailItem('Job Visibility', job.visibility)}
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
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-800">
                Contact Information
              </h2>

              <p className="whitespace-pre-line text-sm leading-6 text-slate-600">
                {job.contactInformation ||
                  'Contact information not provided.'}
              </p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}

export default StudentJobDetails
