import { apiFetch } from '../../services/api'
import type {
  Internship,
  InternshipFormData,
  InternshipApplication,
  InternshipApplicationStatus,
  InternshipFilters,
} from './types'

const BASE_URL = '/api/internships'

// HR: Get internships belonging to the logged-in company
export async function getHRInternships(): Promise<Internship[]> {
  return apiFetch<Internship[]>(`${BASE_URL}/manage`)
}

// HR: Get one internship
export async function getHRInternship(id: number): Promise<Internship> {
  return apiFetch<Internship>(`${BASE_URL}/manage/${id}`)
}

// HR: Create internship as draft
export async function createInternship(
  data: InternshipFormData,
): Promise<Internship> {
  return apiFetch<Internship>(BASE_URL, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// HR: Update draft internship
export async function updateInternship(
  id: number,
  data: Partial<InternshipFormData>,
): Promise<Internship> {
  return apiFetch<Internship>(`${BASE_URL}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// HR: Publish internship
export async function publishInternship(id: number): Promise<Internship> {
  return apiFetch<Internship>(`${BASE_URL}/${id}/publish`, {
    method: 'POST',
  })
}

// HR: Close internship
export async function closeInternship(id: number): Promise<Internship> {
  return apiFetch<Internship>(`${BASE_URL}/${id}/close`, {
    method: 'POST',
  })
}

// Student: Discover published internships
export async function getStudentInternships(
  filters: InternshipFilters = {},
): Promise<Internship[]> {
  const params = new URLSearchParams()

  if (filters.q) params.set('q', filters.q)
  if (filters.domain) params.set('domain', filters.domain)
  if (filters.work_mode) params.set('work_mode', filters.work_mode)
  if (filters.location) params.set('location', filters.location)

  const query = params.toString()

  return apiFetch<Internship[]>(
    query ? `${BASE_URL}?${query}` : BASE_URL,
  )
}

// Student: Get published internship details
export async function getStudentInternship(
  id: number,
): Promise<Internship> {
  return apiFetch<Internship>(`${BASE_URL}/${id}`)
}

// Student: Apply for an internal internship
export async function applyForInternship(
  id: number,
): Promise<InternshipApplication> {
  return apiFetch<InternshipApplication>(`${BASE_URL}/${id}/apply`, {
    method: 'POST',
  })
}

// Student: View own applications
export async function getMyInternshipApplications(): Promise<InternshipApplication[]> {
  return apiFetch<InternshipApplication[]>(`${BASE_URL}/applications/me`)
}

// HR: View applicants for an internship
export async function getInternshipApplicants(
  id: number,
): Promise<InternshipApplication[]> {
  return apiFetch<InternshipApplication[]>(`${BASE_URL}/${id}/applications`)
}

// HR: Update applicant status
export async function updateInternshipApplicationStatus(
  applicationId: number,
  status: InternshipApplicationStatus,
): Promise<InternshipApplication> {
  return apiFetch<InternshipApplication>(
    `${BASE_URL}/applications/${applicationId}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  )
}
