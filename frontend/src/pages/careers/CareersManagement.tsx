import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/useAuth'
import { apiFetch } from '../../services/api'

type JobStatus = 'Draft' | 'Active' | 'Closed' | 'Expired'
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
  status: JobStatus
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

type Applicant = {
  id: number
  jobId: number
  studentName: string
  studentEmail: string
  department: string
  graduationYear: string
  status: string
  appliedAt: string
}

type JobForm = {
  title: string
  company: string
  location: string
  jobType: string
  salary: string
  salaryCurrency: string
  eligibility: string
  description: string
  deadline: string
  category: string
  workMode: string
  requiredSkills: string
  requiredBranches: string
  graduationYears: string
  minCgpa: string
  maxBacklogs: string
  minExperienceYears: string
  maxExperienceYears: string
  experienceLevel: 'Any' | 'Fresher' | 'Experienced'
  recruitmentType: 'Campus' | 'Off-campus' | 'Both'
  isWalkIn: boolean
  applicationUrl: string
}

const emptyForm: JobForm = {
  title: '',
  company: '',
  location: '',
  jobType: 'Full-time',
  salary: '',
  salaryCurrency: 'INR',
  eligibility: '',
  description: '',
  deadline: '',
  category: '',
  workMode: '',
  requiredSkills: '',
  requiredBranches: '',
  graduationYears: '',
  minCgpa: '',
  maxBacklogs: '',
  minExperienceYears: '',
  maxExperienceYears: '',
  experienceLevel: 'Any',
  recruitmentType: 'Both',
  isWalkIn: false,
  applicationUrl: '',
}

const applicationStatuses = ['Under Review', 'Shortlisted', 'Interview', 'Offered', 'Rejected']
const inputClass = 'w-full rounded-lg border border-slate-300 p-3'
const splitList = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean)

function CareersManagement() {
  const { user } = useAuth()
  const [jobs, setJobs] = useState<Job[]>([])
  const [search, setSearch] = useState('')
  const [scopeFilter, setScopeFilter] = useState<'all' | 'college' | 'global'>('all')
  const [showForm, setShowForm] = useState(false)
  const [editingJobId, setEditingJobId] = useState<number | null>(null)
  const [form, setForm] = useState<JobForm>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [applicantsJob, setApplicantsJob] = useState<Job | null>(null)
  const [applicants, setApplicants] = useState<Applicant[]>([])
  const [applicantsLoading, setApplicantsLoading] = useState(false)
  const [applicantsError, setApplicantsError] = useState('')

  async function loadJobs() {
    setLoading(true)
    setError('')
    try {
      setJobs(await apiFetch<Job[]>('/api/jobs'))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load jobs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    apiFetch<Job[]>('/api/jobs')
      .then((loadedJobs) => { if (active) setJobs(loadedJobs) })
      .catch((caught: unknown) => { if (active) setError(caught instanceof Error ? caught.message : 'Unable to load jobs') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = event.target
    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? (event.target as HTMLInputElement).checked : value,
    }))
  }

  function formPayload() {
    return {
      title: form.title.trim(),
      company: form.company.trim(),
      location: form.location.trim() || null,
      jobType: form.jobType || null,
      salary: form.salary.trim() || null,
      salaryCurrency: form.salaryCurrency.trim().toUpperCase() || null,
      eligibility: form.eligibility.trim() || null,
      description: form.description.trim(),
      deadline: form.deadline || null,
      category: form.category.trim() || null,
      workMode: form.workMode || null,
      requiredSkills: splitList(form.requiredSkills),
      requiredBranches: splitList(form.requiredBranches),
      graduationYears: splitList(form.graduationYears),
      minCgpa: form.minCgpa ? Number(form.minCgpa) : null,
      maxBacklogs: form.maxBacklogs ? Number(form.maxBacklogs) : null,
      minExperienceYears: form.minExperienceYears ? Number(form.minExperienceYears) : null,
      maxExperienceYears: form.maxExperienceYears ? Number(form.maxExperienceYears) : null,
      experienceLevel: form.experienceLevel,
      recruitmentType: form.recruitmentType,
      isWalkIn: form.isWalkIn,
      applicationUrl: form.applicationUrl.trim() || null,
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = formPayload()
      if (editingJobId === null) {
        await apiFetch<Job>('/api/jobs', {
          method: 'POST',
          body: JSON.stringify({ ...payload, status: 'Draft' }),
        })
      } else {
        await apiFetch<Job>(`/api/jobs/${editingJobId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      }
      await loadJobs()
      setForm(emptyForm)
      setEditingJobId(null)
      setShowForm(false)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save job')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm('Delete this job? Jobs with applications cannot be deleted.')) return
    setError('')
    try {
      await apiFetch(`/api/jobs/${id}`, { method: 'DELETE' })
      await loadJobs()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to delete job')
    }
  }

  async function transitionJob(job: Job, action: 'publish' | 'close' | 'reopen') {
    setError('')
    try {
      await apiFetch<Job>(`/api/jobs/${job.id}/${action}`, { method: 'POST' })
      await loadJobs()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update job status')
    }
  }

  async function openApplicants(job: Job) {
    setApplicantsJob(job)
    setApplicants([])
    setApplicantsError('')
    setApplicantsLoading(true)
    try {
      setApplicants(await apiFetch<Applicant[]>(`/api/jobs/${job.id}/applications?pageSize=100`))
    } catch (caught) {
      setApplicantsError(caught instanceof Error ? caught.message : 'Unable to load applicants')
    } finally {
      setApplicantsLoading(false)
    }
  }

  async function updateApplicant(application: Applicant, status: string) {
    setApplicantsError('')
    try {
      const updated = await apiFetch<Applicant>(`/api/applications/${application.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setApplicants((current) => current.map((item) => item.id === updated.id ? updated : item))
    } catch (caught) {
      setApplicantsError(caught instanceof Error ? caught.message : 'Unable to update application')
    }
  }

  const canManage = (job: Job) => user?.role === 'HR'
    ? job.collegeId === null
    : user?.role === 'TPO' && user.collegeId !== null && job.collegeId === user.collegeId

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch = `${job.title} ${job.company} ${job.location ?? ''}`.toLowerCase().includes(search.trim().toLowerCase())
    const matchesScope = scopeFilter === 'all'
      || (scopeFilter === 'college' && user?.collegeId !== null && job.collegeId === user?.collegeId)
      || (scopeFilter === 'global' && job.collegeId === null)
    return matchesSearch && matchesScope
  })

  function startEditing(job: Job) {
    setForm({
      title: job.title,
      company: job.company,
      location: job.location ?? '',
      jobType: job.jobType ?? '',
      salary: job.salary ?? '',
      salaryCurrency: job.salaryCurrency ?? 'INR',
      eligibility: job.eligibility ?? '',
      description: job.description,
      deadline: job.deadline ?? '',
      category: job.category ?? '',
      workMode: job.workMode ?? '',
      requiredSkills: job.requiredSkills.join(', '),
      requiredBranches: job.requiredBranches.join(', '),
      graduationYears: job.graduationYears.join(', '),
      minCgpa: job.minCgpa?.toString() ?? '',
      maxBacklogs: job.maxBacklogs?.toString() ?? '',
      minExperienceYears: job.minExperienceYears?.toString() ?? '',
      maxExperienceYears: job.maxExperienceYears?.toString() ?? '',
      experienceLevel: job.experienceLevel,
      recruitmentType: job.recruitmentType,
      isWalkIn: job.isWalkIn,
      applicationUrl: job.applicationUrl ?? '',
    })
    setEditingJobId(job.id)
    setShowForm(true)
  }

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-bold text-slate-800">{user?.role === 'HR' ? 'Global Job Management' : 'College Career Opportunities'}</h2>
        <p className="mt-1 text-slate-500">{user?.role === 'HR' ? 'HR manages global jobs only.' : 'TPOs manage their college jobs and may view global opportunities.'}</p>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {loading && <p className="text-slate-500">Loading jobs...</p>}
      {!loading && error && <button type="button" onClick={() => void loadJobs()} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Retry loading jobs</button>}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-semibold text-slate-800">Job openings</h3>
          <div className="flex flex-col gap-3 sm:flex-row">
            {user?.role === 'TPO' && (
              <select aria-label="Filter job ownership" value={scopeFilter} onChange={(event) => setScopeFilter(event.target.value as 'all' | 'college' | 'global')} className={inputClass}>
                <option value="all">All visible jobs</option><option value="college">My college</option><option value="global">Global</option>
              </select>
            )}
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, company, location" className={inputClass} />
            <button type="button" onClick={() => { setShowForm((open) => !open); setEditingJobId(null); setForm(emptyForm) }} className="whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
              {showForm ? 'Cancel' : '+ Create draft'}
            </button>
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="mb-6 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="font-semibold">{editingJobId === null ? 'Create a job draft' : 'Edit job'}</h4>
            <div className="grid gap-3 md:grid-cols-2">
              <label>Job title *<input name="title" value={form.title} onChange={handleChange} required maxLength={150} className={inputClass} /></label>
              <label>Company *<input name="company" value={form.company} onChange={handleChange} required maxLength={150} className={inputClass} /></label>
              <label>Category<input name="category" value={form.category} onChange={handleChange} maxLength={100} className={inputClass} /></label>
              <label>Location<input name="location" value={form.location} onChange={handleChange} maxLength={150} className={inputClass} /></label>
              <label>Employment type
                <select name="jobType" value={form.jobType} onChange={handleChange} className={inputClass}>
                  <option value="">Select type</option>{['Full-time', 'Part-time', 'Internship', 'Contract', 'Graduate Trainee', 'Apprenticeship', 'Other'].map((type) => <option key={type}>{type}</option>)}
                </select>
              </label>
              <label>Work mode
                <select name="workMode" value={form.workMode} onChange={handleChange} className={inputClass}>
                  <option value="">Select work mode</option><option>On-site</option><option>Hybrid</option><option>Remote</option>
                </select>
              </label>
              <label>Salary / compensation<input name="salary" value={form.salary} onChange={handleChange} maxLength={100} className={inputClass} /></label>
              <label>Currency code<input name="salaryCurrency" value={form.salaryCurrency} onChange={handleChange} minLength={3} maxLength={3} className={inputClass} /></label>
              <label>Application deadline<input type="date" name="deadline" value={form.deadline} onChange={handleChange} className={inputClass} /></label>
              <label>Experience level
                <select name="experienceLevel" value={form.experienceLevel} onChange={handleChange} className={inputClass}><option>Any</option><option>Fresher</option><option>Experienced</option></select>
              </label>
              <label>Recruitment type
                <select name="recruitmentType" value={form.recruitmentType} onChange={handleChange} className={inputClass}><option>Both</option><option>Campus</option><option>Off-campus</option></select>
              </label>
              <label>Required skills (comma separated)<input name="requiredSkills" value={form.requiredSkills} onChange={handleChange} className={inputClass} /></label>
              <label>Eligible branches (comma separated)<input name="requiredBranches" value={form.requiredBranches} onChange={handleChange} className={inputClass} /></label>
              <label>Graduation years (comma separated)<input name="graduationYears" value={form.graduationYears} onChange={handleChange} className={inputClass} /></label>
              <label>Minimum CGPA<input type="number" name="minCgpa" min="0" max="10" step="0.01" value={form.minCgpa} onChange={handleChange} className={inputClass} /></label>
              <label>Maximum backlogs<input type="number" name="maxBacklogs" min="0" step="1" value={form.maxBacklogs} onChange={handleChange} className={inputClass} /></label>
              <label>Minimum experience (years)<input type="number" name="minExperienceYears" min="0" step="0.1" value={form.minExperienceYears} onChange={handleChange} className={inputClass} /></label>
              <label>Maximum experience (years)<input type="number" name="maxExperienceYears" min="0" step="0.1" value={form.maxExperienceYears} onChange={handleChange} className={inputClass} /></label>
              <label>Application URL<input type="url" name="applicationUrl" value={form.applicationUrl} onChange={handleChange} maxLength={2048} className={inputClass} /></label>
              <label className="flex items-center gap-2 pt-8"><input type="checkbox" name="isWalkIn" checked={form.isWalkIn} onChange={handleChange} /> Walk-in interview</label>
            </div>
            <label className="block">Eligibility criteria<textarea name="eligibility" value={form.eligibility} onChange={handleChange} rows={2} className={inputClass} /></label>
            <label className="block">Job description *<textarea name="description" value={form.description} onChange={handleChange} required rows={4} className={inputClass} /></label>
            <button type="submit" disabled={saving} className="rounded-lg bg-green-700 px-5 py-2 text-white disabled:opacity-60">{saving ? 'Saving...' : editingJobId === null ? 'Save Draft' : 'Save Changes'}</button>
          </form>
        )}

        {!loading && filteredJobs.length === 0 && <p className="rounded-lg bg-slate-50 p-5 text-center text-slate-500">{jobs.length === 0 ? 'No jobs are available for this role yet.' : 'No jobs match your search and ownership filter.'}</p>}
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredJobs.map((job) => (
            <article key={job.id} className="rounded-xl border border-slate-200 p-5">
              <div className="flex items-start justify-between gap-3">
                <div><h4 className="text-lg font-semibold text-slate-800">{job.title}</h4><p className="mt-1 font-medium text-blue-700">{job.company}</p></div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{job.status}</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">{job.collegeId === null ? 'Global job' : 'College job'}{job.category ? ` · ${job.category}` : ''}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-slate-600">
                <p>Location: {job.location ?? 'Not set'}</p><p>Work mode: {job.workMode ?? 'Not set'}</p>
                <p>Type: {job.jobType ?? 'Not set'}</p><p>Deadline: {job.deadline ?? 'Not set'}</p>
                <p>Salary: {job.salary ? `${job.salary} ${job.salaryCurrency ?? ''}` : 'Not disclosed'}</p>
                <p>Recruitment: {job.recruitmentType}{job.isWalkIn ? ' · Walk-in' : ''}</p>
              </div>
              <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm text-slate-600">{job.description}</p>
              {job.requiredSkills.length > 0 && <p className="mt-2 text-sm text-slate-500">Skills: {job.requiredSkills.join(', ')}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                {canManage(job) && (
                  <>
                    <button type="button" onClick={() => startEditing(job)} className="rounded-lg bg-amber-500 px-3 py-2 text-sm text-white">Edit</button>
                    <button type="button" onClick={() => void handleDelete(job.id)} className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white">Delete</button>
                    {job.status === 'Draft' && <button type="button" onClick={() => void transitionJob(job, 'publish')} className="rounded-lg bg-green-700 px-3 py-2 text-sm text-white">Publish</button>}
                    {job.status === 'Active' && <button type="button" onClick={() => void transitionJob(job, 'close')} className="rounded-lg bg-orange-600 px-3 py-2 text-sm text-white">Close</button>}
                    {(job.status === 'Closed' || job.status === 'Expired') && <button type="button" onClick={() => void transitionJob(job, 'reopen')} className="rounded-lg bg-green-700 px-3 py-2 text-sm text-white">Reopen</button>}
                    <button type="button" onClick={() => void openApplicants(job)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">View applicants</button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {applicantsJob && (
        <div role="dialog" aria-modal="true" aria-labelledby="applicants-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <section className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between gap-3"><h2 id="applicants-title" className="text-xl font-semibold">Applicants: {applicantsJob.title}</h2><button type="button" onClick={() => setApplicantsJob(null)} className="text-slate-600">Close</button></div>
            {applicantsLoading && <p className="mt-4 text-slate-500">Loading applicants...</p>}
            {applicantsError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{applicantsError}</p>}
            {!applicantsLoading && !applicantsError && applicants.length === 0 && <p className="mt-4 text-slate-500">No applications have been received.</p>}
            <ul className="mt-4 divide-y divide-slate-100">
              {applicants.map((applicant) => (
                <li key={applicant.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div><p className="font-medium">{applicant.studentName}</p><p className="text-sm text-slate-500">{applicant.studentEmail} · {applicant.department} · {applicant.graduationYear}</p></div>
                  <label className="text-sm">Status
                    <select value={applicant.status} onChange={(event) => void updateApplicant(applicant, event.target.value)} className="ml-2 rounded-lg border border-slate-300 p-2">
                      <option value={applicant.status}>{applicant.status}</option>
                      {applicationStatuses.filter((status) => status !== applicant.status).map((status) => <option key={status}>{status}</option>)}
                    </select>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  )
}

export default CareersManagement
