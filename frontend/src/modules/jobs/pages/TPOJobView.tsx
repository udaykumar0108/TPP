
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type Job = {
  id: string
  title?: string
  companyName?: string
  company?: string
  location?: string
  employmentType?: string
  workMode?: string
  salary?: string
  currency?: string
  description?: string
  skills?: string[] | string
  degree?: string
  branches?: string[] | string
  graduationYears?: string[] | string
  cgpa?: string
  backlogs?: string
  deadline?: string
  targetColleges?: string[] | string
  status?: string
}

type Announcement = {
  id: string
  jobId: string
  jobTitle: string
  companyName: string
  collegeName: string
  message: string
  announcedAt: string
}

const getSavedJobs = (): Job[] => {
  try {
    const saved = localStorage.getItem('tpp_jobs')
    return saved ? JSON.parse(saved) as Job[] : []
  } catch {
    return []
  }
}

const toList = (value?: string[] | string): string[] => {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    return value.split(',').map(item => item.trim()).filter(Boolean)
  }
  return []
}

const TPOJobView = () => {
  const navigate = useNavigate()

  const [collegeName, setCollegeName] = useState('')
  const [search, setSearch] = useState('')
  const [jobs, setJobs] = useState<Job[]>(getSavedJobs)
  const [message, setMessage] = useState('')

  const filteredJobs = useMemo(() => {
    const college = collegeName.trim().toLowerCase()
    const query = search.trim().toLowerCase()

    if (!college) return []

    return jobs.filter(job => {
      const status = job.status?.toUpperCase()
      const isOpen = status === 'OPEN' || status === 'PUBLISHED'

      const targetedColleges = toList(job.targetColleges)
      const isTargeted = targetedColleges.some(
        name => name.toLowerCase() === college
      )

      const matchesSearch = [
        job.title,
        job.companyName,
        job.company,
        job.location,
        job.description,
      ].some(value => value?.toLowerCase().includes(query))

      return isOpen && isTargeted && matchesSearch
    })
  }, [jobs, collegeName, search])

  const announceJob = (job: Job) => {
    if (!collegeName.trim()) {
      setMessage('Please enter your college name.')
      return
    }

    try {
      const existing = JSON.parse(
        localStorage.getItem('tpp_job_announcements') || '[]'
      ) as Announcement[]

      const alreadyAnnounced = existing.some(
        item =>
          item.jobId === job.id &&
          item.collegeName.toLowerCase() === collegeName.trim().toLowerCase()
      )

      if (alreadyAnnounced) {
        setMessage('This job has already been announced to this college.')
        return
      }

      const announcement: Announcement = {
        id: crypto.randomUUID(),
        jobId: job.id,
        jobTitle: job.title || 'Untitled Job',
        companyName: job.companyName || job.company || 'Company',
        collegeName: collegeName.trim(),
        message: `New job opportunity: ${job.title || 'Job'}. Apply before ${job.deadline || 'the deadline'}.`,
        announcedAt: new Date().toISOString(),
      }

      localStorage.setItem(
        'tpp_job_announcements',
        JSON.stringify([...existing, announcement])
      )

      setMessage('Job announcement saved successfully!')
    } catch {
      setMessage('Unable to save the announcement.')
    }
  }

  const refreshJobs = () => {
    setJobs(getSavedJobs())
    setMessage('Job list refreshed.')
  }

  const formatDate = (date?: string) => {
    if (!date) return 'Not specified'

    const parsed = new Date(`${date}T00:00:00`)
    return Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleDateString('en-IN')
  }

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-purple-600">
              TPO WORKSPACE
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-800">
            College Job Opportunities
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View jobs targeted to your college and announce opportunities to students.
          </p>
        </div>

        <button
          onClick={refreshJobs}
          className="rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm font-semibold text-purple-700 hover:bg-purple-50"
        >
          ↻ Refresh Jobs
        </button>
      </div>

      {/* College Filter */}
      <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          College Name
        </label>

        <input
          type="text"
          value={collegeName}
          onChange={event => setCollegeName(event.target.value)}
          placeholder="Enter the exact college name"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
        />

        <p className="mt-2 text-xs text-slate-500">
          Jobs will be filtered using the target college names saved by HR.
        </p>
      </div>

      {/* Search and Count */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Targeted Jobs
          </h2>
          <p className="text-sm text-slate-500">
            {filteredJobs.length} matching job(s) found
          </p>
        </div>

        <input
          type="text"
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Search job or company..."
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-purple-500 sm:max-w-xs"
        />
      </div>

      {/* Feedback */}
      {message && (
        <div className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-800">
          {message}
        </div>
      )}

      {/* Jobs */}
      {!collegeName.trim() ? (
        <div className="rounded-2xl border border-dashed border-purple-200 bg-white p-10 text-center">
          <div className="text-4xl">🏫</div>
          <h3 className="mt-3 font-bold text-slate-800">
            Enter Your College Name
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Enter your college name to view jobs targeted to your institution.
          </p>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="text-4xl">📭</div>
          <h3 className="mt-3 font-bold text-slate-800">
            No Targeted Jobs Found
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            No open jobs are currently targeted to this college.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {filteredJobs.map(job => (
            <div
              key={job.id}
              className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    {job.title || 'Untitled Job'}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-purple-700">
                    {job.companyName || job.company || 'Company not specified'}
                  </p>
                </div>

                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  OPEN
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Location</p>
                  <p className="mt-1 font-semibold text-slate-700">
                    {job.location || 'Not specified'}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Employment Type</p>
                  <p className="mt-1 font-semibold text-slate-700">
                    {job.employmentType || 'Not specified'}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Work Mode</p>
                  <p className="mt-1 font-semibold text-slate-700">
                    {job.workMode || 'Not specified'}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Application Deadline</p>
                  <p className="mt-1 font-semibold text-red-600">
                    {formatDate(job.deadline)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    Eligibility
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Degree: {job.degree || 'Not specified'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Branches: {toList(job.branches).join(', ') || 'Not specified'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Graduation Years: {toList(job.graduationYears).join(', ') || 'Not specified'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    CGPA: {job.cgpa || 'Not specified'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Backlog Criteria: {job.backlogs || 'Not specified'}
                  </p>
                </div>

                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    Required Skills
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {toList(job.skills).length > 0 ? (
                      toList(job.skills).map(skill => (
                        <span
                          key={skill}
                          className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-slate-500">
                        Not specified
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <button
                  onClick={() =>
                    navigate('/jobs/details', {
                      state: { jobId: job.id },
                    })
                  }
                  className="rounded-xl border border-purple-200 px-4 py-2.5 text-sm font-semibold text-purple-700 hover:bg-purple-50"
                >
                  View Job
                </button>

                <button
                  onClick={() => announceJob(job)}
                  className="rounded-xl bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800"
                >
                  Announce to Students
                </button>

                <button
                  onClick={() =>
                    navigate('/jobs/applicants', {
                      state: { jobId: job.id },
                    })
                  }
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View Applications
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}

export default TPOJobView
