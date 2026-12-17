import { apiFetch } from './api'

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

export function listJobs(params: {
  status?: JobStatus
  search?: string
  pageSize?: number
} = {}): Promise<JobRecord[]> {
  const query = new URLSearchParams()
  if (params.status) query.set('status', params.status)
  if (params.search?.trim()) query.set('search', params.search.trim())
  if (params.pageSize) query.set('pageSize', String(params.pageSize))
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return apiFetch<JobRecord[]>(`/api/jobs${suffix}`)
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
    deadline: job.application_deadline,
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
    targetCollegeIds: [],
    createdAt: job.created_at,
  }
}

export async function getJob(jobId: number | string): Promise<JobRecord> {
  const job = await apiFetch<ApiJobResponse>(`/api/jobs/${jobId}`)
  return mapApiJob(job)
}

export function createJob(payload: JobWritePayload): Promise<JobRecord> {
  return apiFetch<JobRecord>('/api/jobs', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateJob(
  jobId: number | string,
  payload: Partial<JobWritePayload>,
): Promise<JobRecord> {
  return apiFetch<JobRecord>(`/api/jobs/${jobId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function publishJob(jobId: number | string): Promise<JobRecord> {
  return apiFetch<JobRecord>(`/api/jobs/${jobId}/publish`, { method: 'POST' })
}

export function closeJob(jobId: number | string): Promise<JobRecord> {
  return apiFetch<JobRecord>(`/api/jobs/${jobId}/close`, { method: 'POST' })
}

export function reopenJob(jobId: number | string): Promise<JobRecord> {
  return apiFetch<JobRecord>(`/api/jobs/${jobId}/reopen`, { method: 'POST' })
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
