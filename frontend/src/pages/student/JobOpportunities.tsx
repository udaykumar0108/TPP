import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../services/api'

type Job = {
  id: number
  collegeId: number | null
  title: string
  company: string
  location: string | null
  jobType: string | null
  salary: string | null
  salaryCurrency: string | null
  eligibility: string | null
  description: string
  deadline: string | null
  status: string
  category: string | null
  workMode: 'On-site' | 'Hybrid' | 'Remote' | null
  requiredSkills: string[]
  requiredBranches: string[]
  graduationYears: string[]
  minCgpa: number | null
  maxBacklogs: number | null
  minExperienceYears: number | null
  maxExperienceYears: number | null
  experienceLevel: 'Any' | 'Fresher' | 'Experienced'
  recruitmentType: 'Campus' | 'Off-campus' | 'Both'
  isWalkIn: boolean
  applicationUrl: string | null
}

type SavedOpportunity = { id: number; jobId: number; job: Job }
type Application = { id: number; jobId: number; jobTitle: string | null; company: string | null; status: string; appliedAt: string }

const queryKeys = [
  'search', 'location', 'jobType', 'category', 'workMode', 'experienceLevel',
  'recruitmentType', 'walkIn', 'skill', 'eligibility', 'branch', 'graduationYear',
] as const

function JobOpportunities() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [saved, setSaved] = useState<SavedOpportunity[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [filters, setFilters] = useState<Record<(typeof queryKeys)[number], string>>({
    search: '',
    location: '',
    jobType: '',
    category: '',
    workMode: '',
    experienceLevel: '',
    recruitmentType: '',
    walkIn: '',
    skill: '',
    eligibility: '',
    branch: '',
    graduationYear: '',
  })
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [savingAction, setSavingAction] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadJobs = useCallback(async () => {
    setError('')
    try {
      const params = new URLSearchParams()
      for (const key of queryKeys) {
        const value = filters[key].trim()
        if (value) params.set(key, value)
      }
      const query = params.size > 0 ? `?${params.toString()}` : ''
      setJobs(await apiFetch<Job[]>(`/api/jobs/active${query}`))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load opportunities')
    } finally {
      setLoading(false)
    }
  }, [filters])

  async function loadStudentActivity() {
    try {
      const [savedJobs, myApplications] = await Promise.all([
        apiFetch<SavedOpportunity[]>('/api/opportunities/saved'),
        apiFetch<Application[]>('/api/applications/me'),
      ])
      setSaved(savedJobs)
      setApplications(myApplications)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load saved jobs and applications')
    }
  }

  useEffect(() => {
    let active = true
    const params = new URLSearchParams()
    for (const key of queryKeys) {
      const value = filters[key].trim()
      if (value) params.set(key, value)
    }
    const query = params.size > 0 ? `?${params.toString()}` : ''
    apiFetch<Job[]>(`/api/jobs/active${query}`)
      .then((availableJobs) => { if (active) setJobs(availableJobs) })
      .catch((caught: unknown) => { if (active) setError(caught instanceof Error ? caught.message : 'Unable to load opportunities') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [filters])

  useEffect(() => {
    let active = true
    Promise.all([
      apiFetch<SavedOpportunity[]>('/api/opportunities/saved'),
      apiFetch<Application[]>('/api/applications/me'),
    ])
      .then(([savedJobs, myApplications]) => {
        if (active) {
          setSaved(savedJobs)
          setApplications(myApplications)
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load saved jobs and applications')
      })
    return () => { active = false }
  }, [])

  const jobTypes = [...new Set(jobs.map((job) => job.jobType).filter((value): value is string => Boolean(value)))].sort()
  const categories = [...new Set(jobs.map((job) => job.category).filter((value): value is string => Boolean(value)))].sort()
  const savedByJobId = new Map(saved.map((item) => [item.jobId, item]))
  const applicationsByJobId = new Map(applications.map((item) => [item.jobId, item]))

  async function toggleSaved(job: Job) {
    setError('')
    setMessage('')
    setSavingAction(`saved-${job.id}`)
    try {
      const existing = savedByJobId.get(job.id)
      if (existing) {
        await apiFetch(`/api/opportunities/saved/${existing.id}`, { method: 'DELETE' })
        setSaved((current) => current.filter((item) => item.id !== existing.id))
        setMessage('Opportunity removed from saved jobs.')
      } else {
        const created = await apiFetch<SavedOpportunity>('/api/opportunities/saved', {
          method: 'POST',
          body: JSON.stringify({ jobId: job.id }),
        })
        setSaved((current) => [created, ...current])
        setMessage('Opportunity saved.')
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update saved opportunities')
    } finally {
      setSavingAction('')
    }
  }

  async function applyToJob(job: Job) {
    setError('')
    setMessage('')
    setSavingAction(`apply-${job.id}`)
    try {
      const created = await apiFetch<Application>('/api/applications', {
        method: 'POST',
        body: JSON.stringify({ jobId: job.id }),
      })
      setApplications((current) => [created, ...current])
      setMessage('Your application was submitted successfully.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to submit application')
    } finally {
      setSavingAction('')
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">Job Opportunities</h1>
        <p className="mt-1 text-slate-500">Browse active openings and review each listing's eligibility requirements.</p>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-700">{message}</p>}
      {!loading && error && <button type="button" onClick={() => { setLoading(true); setError(''); void loadJobs(); void loadStudentActivity() }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Retry loading opportunities</button>}

      <section aria-label="Search and filter job opportunities" className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
        <input type="search" aria-label="Search opportunities" value={filters.search} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, search: event.target.value })) }} placeholder="Search title, company or location" className="rounded-lg border border-slate-300 p-3" />
        <input type="search" aria-label="Filter by location" value={filters.location} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, location: event.target.value })) }} placeholder="Location" className="rounded-lg border border-slate-300 p-3" />
        <select aria-label="Filter by job type" value={filters.jobType} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, jobType: event.target.value })) }} className="rounded-lg border border-slate-300 bg-white p-3">
          <option value="">All employment types</option>{jobTypes.map((jobType) => <option key={jobType}>{jobType}</option>)}
        </select>
        <select aria-label="Filter by category" value={filters.category} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, category: event.target.value })) }} className="rounded-lg border border-slate-300 bg-white p-3">
          <option value="">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}
        </select>
        <select aria-label="Filter by work mode" value={filters.workMode} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, workMode: event.target.value })) }} className="rounded-lg border border-slate-300 bg-white p-3">
          <option value="">All work modes</option><option>On-site</option><option>Hybrid</option><option>Remote</option>
        </select>
        <select aria-label="Filter by experience level" value={filters.experienceLevel} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, experienceLevel: event.target.value })) }} className="rounded-lg border border-slate-300 bg-white p-3">
          <option value="">All experience levels</option><option>Fresher</option><option>Experienced</option><option>Any</option>
        </select>
        <select aria-label="Filter by recruitment type" value={filters.recruitmentType} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, recruitmentType: event.target.value })) }} className="rounded-lg border border-slate-300 bg-white p-3">
          <option value="">Campus and off-campus</option><option>Campus</option><option>Off-campus</option>
        </select>
        <select aria-label="Filter walk-in opportunities" value={filters.walkIn} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, walkIn: event.target.value })) }} className="rounded-lg border border-slate-300 bg-white p-3">
          <option value="">All interview types</option><option value="true">Walk-in</option><option value="false">Not walk-in</option>
        </select>
        <input type="search" aria-label="Filter by required skill" value={filters.skill} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, skill: event.target.value })) }} placeholder="Required skill" className="rounded-lg border border-slate-300 p-3" />
        <input type="search" aria-label="Filter by eligibility" value={filters.eligibility} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, eligibility: event.target.value })) }} placeholder="Eligibility keyword" className="rounded-lg border border-slate-300 p-3" />
        <input type="search" aria-label="Filter by branch" value={filters.branch} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, branch: event.target.value })) }} placeholder="Eligible branch" className="rounded-lg border border-slate-300 p-3" />
        <input type="search" aria-label="Filter by graduation year" value={filters.graduationYear} onChange={(event) => { setLoading(true); setError(''); setFilters((current) => ({ ...current, graduationYear: event.target.value })) }} placeholder="Graduation year" className="rounded-lg border border-slate-300 p-3" />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-800">Saved opportunities</h2>
        {saved.length === 0 ? <p className="mt-2 text-sm text-slate-500">You have no saved opportunities.</p> : (
          <ul className="mt-2 divide-y divide-slate-100">
            {saved.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <div><p className="font-medium">{item.job.title}</p><p className="text-sm text-slate-500">{item.job.company} · {item.job.status}</p></div>
                <button type="button" disabled={savingAction === `saved-${item.jobId}`} onClick={() => void toggleSaved(item.job)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-60">Remove saved job</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-800">My applications</h2>
        {applications.length === 0 ? <p className="mt-2 text-sm text-slate-500">You have not applied to any opportunities yet.</p> : (
          <ul className="mt-2 divide-y divide-slate-100">
            {applications.map((application) => (
              <li key={application.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span>{application.jobTitle ?? 'Job'} · {application.company ?? 'Company'}</span>
                <span className="font-medium">{application.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {loading && <p className="text-slate-500">Loading opportunities...</p>}
      {!loading && !error && jobs.length === 0 && <p className="rounded-lg bg-white p-6 text-center text-slate-500">No active opportunities match your profile and selected filters.</p>}
      <div className="grid gap-5 md:grid-cols-2">
        {jobs.map((job) => {
          const currentApplication = applicationsByJobId.get(job.id)
          const currentSaved = savedByJobId.get(job.id)
          return (
            <article key={job.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="text-xl font-semibold text-slate-800">{job.title}</h2><p className="mt-1 font-medium text-blue-700">{job.company}</p></div>
                <span className="shrink-0 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">Active</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-slate-600">
                <p>Location: {job.location ?? 'Not provided'}</p><p>Work mode: {job.workMode ?? 'Not provided'}</p>
                <p>Type: {job.jobType ?? 'Not provided'}</p><p>Deadline: {job.deadline ?? 'Not provided'}</p>
                <p>Salary: {job.salary ? `${job.salary} ${job.salaryCurrency ?? ''}` : 'Not disclosed'}</p><p>Experience: {job.experienceLevel}</p>
                <p>Drive: {job.recruitmentType}</p><p>{job.isWalkIn ? 'Walk-in interview' : 'Scheduled interview'}</p>
              </div>
              <p className="mt-3 line-clamp-3 text-sm text-slate-600">{job.description}</p>
              {job.requiredSkills.length > 0 && <p className="mt-2 text-sm text-slate-600">Skills: {job.requiredSkills.join(', ')}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => setSelectedJob(job)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">View details</button>
                <button type="button" disabled={savingAction === `saved-${job.id}`} onClick={() => void toggleSaved(job)} className="rounded-lg border border-blue-300 px-4 py-2 text-sm text-blue-700 disabled:opacity-60">
                  {currentSaved ? 'Unsave' : 'Save opportunity'}
                </button>
                {currentApplication ? <span className="self-center text-sm font-medium text-green-700">Applied · {currentApplication.status}</span>
                  : job.applicationUrl
                    ? <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">Apply externally</a>
                    : <button type="button" disabled={savingAction === `apply-${job.id}`} onClick={() => void applyToJob(job)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-60">{savingAction === `apply-${job.id}` ? 'Submitting...' : 'Apply'}</button>}
              </div>
            </article>
          )
        })}
      </div>

      {selectedJob && (
        <div role="dialog" aria-modal="true" aria-labelledby="job-details-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-7">
            <div className="flex items-start justify-between gap-4"><div><h2 id="job-details-title" className="text-xl font-semibold text-slate-800">{selectedJob.title}</h2><p className="mt-1 font-medium text-blue-700">{selectedJob.company}</p></div><button type="button" onClick={() => setSelectedJob(null)} className="text-slate-500 hover:text-slate-700">Close</button></div>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                ['Category', selectedJob.category], ['Location', selectedJob.location], ['Work mode', selectedJob.workMode],
                ['Employment type', selectedJob.jobType], ['Salary', selectedJob.salary && `${selectedJob.salary} ${selectedJob.salaryCurrency ?? ''}`],
                ['Experience level', selectedJob.experienceLevel], ['Recruitment', selectedJob.recruitmentType],
                ['Application deadline', selectedJob.deadline], ['Eligible branches', selectedJob.requiredBranches.join(', ')],
                ['Graduation years', selectedJob.graduationYears.join(', ')], ['Minimum CGPA', selectedJob.minCgpa?.toString()],
                ['Maximum backlogs', selectedJob.maxBacklogs?.toString()], ['Required skills', selectedJob.requiredSkills.join(', ')],
              ].map(([label, value]) => <div key={label} className="rounded-lg bg-slate-50 p-3"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt><dd className="mt-1 text-sm text-slate-800">{value || 'Not specified'}</dd></div>)}
            </dl>
            <div className="mt-5"><h3 className="font-semibold text-slate-800">Eligibility</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{selectedJob.eligibility ?? 'No additional eligibility details provided.'}</p><h3 className="mt-4 font-semibold text-slate-800">Description</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{selectedJob.description}</p></div>
          </section>
        </div>
      )}
    </div>
  )
}

export default JobOpportunities
