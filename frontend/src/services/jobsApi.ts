import { apiFetch } from './api'
import { readSession } from '../auth/session'

export type JobStatus = 'Draft' | 'Active' | 'Closed' | 'Expired'
export type WorkMode = 'On-site' | 'Hybrid' | 'Remote'
export type ExperienceLevel = 'Any' | 'Fresher' | 'Experienced'
export type RecruitmentType = 'Campus' | 'Off-campus' | 'Both'

export type JobRecord = {
  id: number
  collegeId: number | null
  recruiterId: number | null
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
  workMode: WorkMode | null
  requiredSkills: string[]
  degree: string | null
  requiredBranches: string[]
  graduationYears: string[]
  minCgpa: number | null
  maxBacklogs: number | null
  minExperienceYears: number | null
  maxExperienceYears: number | null
  experienceLevel: ExperienceLevel
  recruitmentType: RecruitmentType
  isWalkIn: boolean
  applicationUrl: string | null
  recruitmentStages: string[]
  contactInformation: string | null
  targetCollegeIds: number[]
  createdAt: string
}

export type JobWritePayload = {
  title: string
  company: string
  location: string | null
  jobType: string | null
  salary: string | null
  salaryCurrency: string | null
  eligibility: string | null
  description: string
  deadline: string | null
  status: 'Draft' | 'Active' | 'Closed'
  category: string | null
  workMode: WorkMode | null
  requiredSkills: string[]
  degree: string | null
  requiredBranches: string[]
  graduationYears: string[]
  minCgpa: number | null
  maxBacklogs: number | null
  minExperienceYears: number | null
  maxExperienceYears: number | null
  experienceLevel: ExperienceLevel
  recruitmentType: RecruitmentType
  isWalkIn: boolean
  applicationUrl: string | null
  recruitmentStages: string[]
  contactInformation: string | null
  targetCollegeIds: number[]
}

export type JobApplicant = {
  id: number
  jobId: number
  studentId: number
  studentName: string
  studentEmail: string
  department: string
  graduationYear: string
  status: string
  coverLetter: string | null
  appliedAt: string
  updatedAt: string
  jobTitle: string | null
  company: string | null
}

export type SavedOpportunity = {
  id: number
  jobId: number
  createdAt: string
  job: JobRecord
}

export type StudentApplication = {
  id: number
  jobId: number
  studentId: number
  status: string
  appliedAt: string
  updatedAt: string
  jobTitle: string | null
  company: string | null
}

export async function listJobs(params: {
  status?: JobStatus
  search?: string
  pageSize?: number
} = {}): Promise<JobRecord[]> {
  const user = readSession()
  const hr = user?.role === 'HR'
  const rows = await apiFetch<ApiJobResponse[]>(hr ? '/api/jobs/dashboard' : '/api/jobs?limit=100')
  const search = params.search?.trim().toLowerCase()
  return rows.filter(row => !hr || row.recruiter_id === user.id ||
    (user.companyId != null && row.company_id === user.companyId))
    .map(mapApiJob)
    .filter(job => !params.status || job.status === params.status)
    .filter(job => !search || job.title.toLowerCase().includes(search))
    .slice(0, params.pageSize ?? rows.length)
}

export function listActiveJobs(
  filters: Record<string, string | undefined> = {},
): Promise<JobRecord[]> {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value && value.trim()) query.set(key, value.trim())
  }
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return apiFetch<JobRecord[]>(`/api/jobs/active${suffix}`)
}

type ApiJobResponse = {
  id: number
  company_id: number
  target_colleges: string[] | null
  recruiter_id: number
  title: string
  company_name: string | null
  location: string | null
  employment_type: string | null
  work_mode: string | null
  salary_min: number | string | null
  salary_max: number | string | null
  currency: string | null
  description: string
  application_deadline: string | null
  status: string
  category: string | null
  required_skills: string[]
  degree: string | null
  branches: string[] | null
  graduation_years: string[] | null
  cgpa: number | string | null
  backlogs: string | null
  experience: string | null
  created_at: string
}

function mapApiJob(job: ApiJobResponse): JobRecord {
  const statusLabels: Record<string, JobStatus> = {
    DRAFT: 'Draft',
    OPEN: 'Active',
    CLOSED: 'Closed',
    EXPIRED: 'Expired',
    ARCHIVED: 'Closed',
  }
  const workMode = job.work_mode?.toLowerCase().replaceAll('_', '-')
  const salaryMin = job.salary_min === null ? null : String(job.salary_min)
  const salaryMax = job.salary_max === null ? null : String(job.salary_max)
  const salary = salaryMin && salaryMax
    ? `${salaryMin} - ${salaryMax}`
    : salaryMin ?? salaryMax
  const experience = (job.experience ?? '').toLowerCase()
  const experienceLevel: ExperienceLevel = experience.includes('fresher') || experience.includes('entry')
    ? 'Fresher'
    : experience.includes('experience')
      ? 'Experienced'
      : 'Any'
  const backlogs = job.backlogs ? Number.parseInt(job.backlogs, 10) : Number.NaN

  return {
    id: job.id,
    collegeId: null,
    recruiterId: job.recruiter_id,
    title: job.title,
    company: job.company_name || 'Company',
    location: job.location,
    jobType: job.employment_type,
    salary,
    salaryCurrency: job.currency,
    eligibility: null,
    description: job.description,
    deadline: job.application_deadline?.slice(0, 10) ?? null,
    status: statusLabels[job.status] ?? 'Closed',
    category: job.category,
    workMode: workMode === 'on-site' || workMode === 'onsite'
      ? 'On-site'
      : workMode === 'hybrid'
        ? 'Hybrid'
        : workMode === 'remote'
          ? 'Remote'
          : null,
    requiredSkills: job.required_skills ?? [],
    degree: job.degree,
    requiredBranches: job.branches ?? [],
    graduationYears: job.graduation_years ?? [],
    minCgpa: job.cgpa === null ? null : Number(job.cgpa),
    maxBacklogs: Number.isInteger(backlogs) ? backlogs : null,
    minExperienceYears: null,
    maxExperienceYears: null,
    experienceLevel,
    recruitmentType: 'Both',
    isWalkIn: false,
    applicationUrl: null,
    recruitmentStages: [],
    contactInformation: null,
    targetCollegeIds: (job.target_colleges ?? []).map(Number).filter(id => Number.isInteger(id) && id > 0),
    createdAt: job.created_at,
  }
}

export async function getJob(jobId: number | string): Promise<JobRecord> {
  const user = readSession()
  const prefix = user?.role === 'HR' ? '/api/jobs/dashboard' : '/api/jobs'
  const job = await apiFetch<ApiJobResponse>(`${prefix}/${jobId}`)
  if (user?.role === 'HR' && job.recruiter_id !== user.id && job.company_id !== user.companyId) {
    throw new Error('This job belongs to another recruiter.')
  }
  return mapApiJob(job)
}

export function jobFields(payload: JobWritePayload) {
  const { deadline, workMode, jobType, location } = payload
  if (!deadline || !workMode || !jobType || !location) {
    throw new Error('Choose an employment type, work mode, location and application deadline before saving.')
  }
  const end = new Date(`${deadline}T23:59:59Z`)
  if (!Number.isFinite(end.getTime()) || end.getTime() <= Date.now()) {
    throw new Error('Choose an application deadline that has not passed.')
  }
  let low: number | null = null
  let high: number | null = null
  if (payload.salary) {
    const match = payload.salary.replaceAll(',', '').trim().match(/^(?:₹|INR)?\s*(\d+(?:\.\d{1,2})?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d{1,2})?))?\s*(LPA)?$/i)
    if (!match) throw new Error('Enter a salary such as 800000, 8 LPA or 6-8 LPA.')
    const scale = match[3] ? 100000 : 1
    low = Number(match[1]) * scale
    high = match[2] ? Number(match[2]) * scale : null
    if (high !== null && high < low) throw new Error('Enter the lower salary first.')
  }
  return {
    title: payload.title, description: payload.description, category: payload.category,
    company_name: payload.company, employment_type: jobType, work_mode: workMode,
    location, application_deadline: end.toISOString(), required_skills: payload.requiredSkills,
    degree: payload.degree, branches: payload.requiredBranches, graduation_years: payload.graduationYears,
    cgpa: payload.minCgpa, backlogs: payload.maxBacklogs?.toString() ?? null,
    experience: payload.experienceLevel, salary_min: low, salary_max: high,
    currency: payload.salaryCurrency, target_colleges: payload.targetCollegeIds.map(String),
    visibility: payload.targetCollegeIds.length ? 'Restricted' : 'Public',
  }
}

export async function createJob(payload: JobWritePayload): Promise<JobRecord> {
  const user = readSession()
  if (!user || user.role !== 'HR') throw new Error('Sign in with your HR account to create a company job.')
  const fields = jobFields(payload)
  const company = await apiFetch<{ id: number; company_name: string }>('/api/hr/company/')
  if (!company.id) throw new Error('Complete your company profile before creating a job.')
  const created = await apiFetch<ApiJobResponse>('/api/jobs', {
    method: 'POST',
    body: JSON.stringify({ ...fields, company_name: company.company_name, company_id: company.id, recruiter_id: user.id }),
  })
  return mapApiJob(created)
}

export async function updateJob(
  jobId: number | string,
  payload: JobWritePayload,
): Promise<JobRecord> {
  return mapApiJob(await apiFetch<ApiJobResponse>(`/api/jobs/${jobId}`, {
    method: 'PATCH',
    body: JSON.stringify(jobFields(payload)),
  }))
}

export function publishJob(jobId: number | string): Promise<JobRecord> {
  return apiFetch<ApiJobResponse>(`/api/jobs/${jobId}/publish`, { method: 'POST' }).then(mapApiJob)
}

export function closeJob(jobId: number | string): Promise<JobRecord> {
  return apiFetch<ApiJobResponse>(`/api/jobs/${jobId}/close`, { method: 'POST' }).then(mapApiJob)
}

export function reopenJob(jobId: number | string): Promise<JobRecord> {
  return apiFetch<ApiJobResponse>(`/api/jobs/${jobId}/reopen`, { method: 'POST' }).then(mapApiJob)
}

export function deleteJob(jobId: number | string): Promise<void> {
  return apiFetch<void>(`/api/jobs/${jobId}`, { method: 'DELETE' })
}

export function listJobApplicants(jobId: number | string): Promise<JobApplicant[]> {
  return apiFetch<JobApplicant[]>(`/api/jobs/${jobId}/applicants?pageSize=100`)
}

export function updateApplicationStatus(
  applicationId: number,
  status: string,
): Promise<JobApplicant> {
  return apiFetch<JobApplicant>(`/api/applications/${applicationId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function announceJobToStudents(
  jobId: number | string,
  message?: string,
): Promise<{ jobId: number; notifiedCount: number; alreadyAnnounced: boolean }> {
  return apiFetch(`/api/jobs/${jobId}/announce`, {
    method: 'POST',
    body: JSON.stringify(message?.trim() ? { message: message.trim() } : {}),
  })
}

export function listSavedOpportunities(): Promise<SavedOpportunity[]> {
  return apiFetch<SavedOpportunity[]>('/api/opportunities/saved')
}

export function saveOpportunity(jobId: number): Promise<SavedOpportunity> {
  return apiFetch<SavedOpportunity>('/api/opportunities/saved', {
    method: 'POST',
    body: JSON.stringify({ jobId }),
  })
}

export function removeSavedOpportunity(savedId: number): Promise<void> {
  return apiFetch<void>(`/api/opportunities/saved/${savedId}`, { method: 'DELETE' })
}

export function listMyApplications(): Promise<StudentApplication[]> {
  return apiFetch<StudentApplication[]>('/api/applications/me')
}

export function applyToJob(jobId: number): Promise<StudentApplication> {
  return apiFetch<StudentApplication>('/api/applications', {
    method: 'POST',
    body: JSON.stringify({ jobId }),
  })
}

export function formatJobStatusLabel(status: JobStatus): string {
  return status === 'Active' ? 'Published' : status
}

export function jobStatusBadgeClass(status: JobStatus): string {
  switch (status) {
    case 'Active':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200'
    case 'Draft':
      return 'bg-amber-50 text-amber-800 border border-amber-200'
    case 'Closed':
      return 'bg-slate-100 text-slate-700 border border-slate-300'
    case 'Expired':
      return 'bg-rose-50 text-rose-800 border border-rose-200'
  }
}

export function splitJobCsv(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function formatJobSalary(salary: string | null, currency: string | null): string {
  if (!salary) return 'Not disclosed'
  return currency ? `${currency} ${salary}` : salary
}

export function formatJobDate(value: string | null | undefined): string {
  if (!value) return 'Not specified'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}
