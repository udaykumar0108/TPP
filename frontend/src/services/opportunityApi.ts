

import { API_BASE_URL } from '../config/apiBase'

const API_BASE = API_BASE_URL

export type ApiOpportunity = {
  id: number
  title: string
  company: string
  location: string | null
  type: string
  description: string | null
  deadline: string
  provider_id: number
  eligibility_criteria?: string | null
  eligible_courses?: string | null
  eligible_branches?: string | null
  minimum_year?: number | null
  minimum_cgpa?: number | null
  registration_open: boolean
}

export type ApiParticipation = {
  id: number
  student_id: number
  provider_id: number
  opportunity_type: string
  opportunity_id: number
  status: 'Pending' | 'Approved' | 'Rejected'
  attendance_status: 'Not Marked' | 'Present' | 'Absent'
  progress: number
  is_completed: boolean
  certificate_reference: string | null
  registered_at: string | null
  reviewed_at: string | null
  notes: string | null
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.detail || `Request failed with status ${response.status}`
    )
  }

  return data as T
}

// Opportunities
export const getOpportunities = () =>
  request<ApiOpportunity[]>('/api/opportunities/')

export const createOpportunity = (data: {
  title: string
  company: string
  location: string
  type: string
  description: string
  deadline: string
  provider_id: number
}) =>
  request<ApiOpportunity>('/api/opportunities/', {
    method: 'POST',
    body: JSON.stringify(data),
  })

export const deleteOpportunity = (id: number) =>
  request(`/api/opportunities/${id}`, {
    method: 'DELETE',
  })

// Student registration and participation
export const registerForOpportunity = (
  type: string,
  opportunityId: number,
  studentId: number
) =>
  request(
    `/api/opportunities/${encodeURIComponent(type)}/${opportunityId}/register?student_id=${studentId}`,
    { method: 'POST' }
  )

export const getStudentParticipations = (studentId: number) =>
  request<ApiParticipation[]>(
    `/api/students/me/participations?student_id=${studentId}`
  )

// Provider participant management
export const getProviderParticipants = (providerId: number) =>
  request<ApiParticipation[]>(
    `/api/providers/me/participants?provider_id=${providerId}`
  )

export const updateParticipationStatus = (
  participationId: number,
  providerId: number,
  status: 'Approved' | 'Rejected'
) =>
  request(
    `/api/participations/${participationId}/status?provider_id=${providerId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  )

export const updateAttendance = (
  participationId: number,
  providerId: number,
  attendanceStatus: 'Present' | 'Absent'
) =>
  request(
    `/api/participations/${participationId}/attendance?provider_id=${providerId}`,
    {
      method: 'POST',
      body: JSON.stringify({ attendance_status: attendanceStatus }),
    }
  )

export const completeParticipation = (
  participationId: number,
  providerId: number,
  certificateReference: string
) =>
  request(
    `/api/participations/${participationId}/complete?provider_id=${providerId}`,
    {
      method: 'POST',
      body: JSON.stringify({
        progress: 100,
        certificate_reference: certificateReference,
        notes: 'Successfully completed the program',
      }),
    }
  )
