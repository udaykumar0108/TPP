export type InternshipStatus = 'DRAFT' | 'OPEN' | 'CLOSED'

export type ApplicationMethod = 'INTERNAL' | 'EXTERNAL'

export type InternshipApplicationStatus =
  | 'APPLIED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'SELECTED'
  | 'REJECTED'

export interface Internship {
  id: number
  company_id: number
  title: string
  organization: string
  description: string
  domain: string
  required_skills: string[]
  duration: string
  start_date: string
  end_date: string
  work_mode: string
  location: string
  stipend: number | null
  eligibility: string
  application_deadline: string
  application_method: ApplicationMethod
  external_application_url: string | null
  status: InternshipStatus
  created_at: string
  updated_at: string
}

export interface InternshipFormData {
  title: string
  organization: string
  description: string
  domain: string
  required_skills: string[]
  duration: string
  start_date: string
  end_date: string
  work_mode: string
  location: string
  stipend: number | null
  eligibility: string
  application_deadline: string
  application_method: ApplicationMethod
  external_application_url: string | null
}

export interface InternshipApplication {
  id: number
  internship_id: number
  student_id: number
  status: InternshipApplicationStatus
  applied_at: string
  updated_at: string
}

export interface InternshipFilters {
  q?: string
  domain?: string
  work_mode?: string
  location?: string
}
