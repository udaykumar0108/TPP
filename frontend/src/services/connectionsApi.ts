import { getAuthSession, requestJson } from '../api/client'
import { getAccessToken } from '../auth/session'
import { apiFetch } from './api'

export type ConnectionStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'INACTIVE'

export type OrganizationCollege = {
  id: number
  collegeName: string
  collegeCode: string | null
  institutionEmail: string | null
  website: string | null
  collegeType: string | null
  university: string | null
  address: string | null
  city: string | null
  state: string | null
  departments: string | null
  graduationYears: string | null
  placementContact: string | null
  placementEmail: string | null
  placementPhone: string | null
  organizationVerificationStatus: string
  connectionId: number | null
  connectionStatus: ConnectionStatus | null
}

export type OrganizationCompany = {
  id: number
  companyName: string
  website: string
  industry: string
  recruitmentEmail: string
  companySize: string | null
  headquarters: string
  country: string
  status: string
  connectionId: number | null
  connectionStatus: ConnectionStatus | null
}

export type ConnectionRecord = {
  id: number
  companyId: number
  collegeId: number
  initiatedByUserId: number
  initiatedByName: string | null
  decisionByUserId: number | null
  decisionByName: string | null
  message: string | null
  decisionNotes: string | null
  status: ConnectionStatus
  requestedAt: string
  decidedAt: string | null
  cancelledAt: string | null
  createdAt: string
  updatedAt: string
  companyName: string
  companyIndustry: string
  companyHeadquarters: string
  companyCountry: string
  companyWebsite: string
  companyRecruitmentEmail: string
  companySize: string | null
  companyStatus: string
  collegeName: string
  collegeCity: string | null
  collegeState: string | null
  collegeType: string | null
  collegeUniversity: string | null
  collegeWebsite: string | null
  collegeDepartments: string | null
  collegeGraduationYears: string | null
  collegePlacementContact: string | null
  collegePlacementEmail: string | null
  collegePlacementPhone: string | null
  collegeVerificationStatus: string
}

async function connectionRequest<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  if (getAccessToken()) {
    return apiFetch<T>(path, {
      method: options.method ?? 'GET',
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    })
  }
  if (getAuthSession()) {
    return requestJson<T>(path, {
      method: options.method ?? 'GET',
      ...(options.body !== undefined ? { body: options.body } : {}),
    })
  }
  return apiFetch<T>(path, {
    method: options.method ?? 'GET',
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  })
}

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value).trim())
    }
  }
  const encoded = query.toString()
  return encoded ? `?${encoded}` : ''
}

export function listVerifiedColleges(params: {
  search?: string
  city?: string
  state?: string
  collegeType?: string
  department?: string
  graduationYear?: string
} = {}): Promise<OrganizationCollege[]> {
  return connectionRequest<OrganizationCollege[]>(
    `/api/organizations/colleges${buildQuery(params)}`,
  )
}

export function getVerifiedCollege(collegeId: number): Promise<OrganizationCollege> {
  return connectionRequest<OrganizationCollege>(`/api/organizations/colleges/${collegeId}`)
}

export function listVerifiedCompanies(params: {
  search?: string
  industry?: string
  country?: string
} = {}): Promise<OrganizationCompany[]> {
  return connectionRequest<OrganizationCompany[]>(
    `/api/organizations/companies${buildQuery(params)}`,
  )
}

export function getVerifiedCompany(companyId: number): Promise<OrganizationCompany> {
  return connectionRequest<OrganizationCompany>(`/api/organizations/companies/${companyId}`)
}

export function createConnectionRequest(
  collegeId: number,
  message?: string,
): Promise<ConnectionRecord> {
  return connectionRequest<ConnectionRecord>('/api/connections', {
    method: 'POST',
    body: {
      collegeId,
      message: message?.trim() || null,
    },
  })
}

export function listSentConnections(params: {
  status?: ConnectionStatus | ''
  search?: string
} = {}): Promise<ConnectionRecord[]> {
  return connectionRequest<ConnectionRecord[]>(
    `/api/connections/sent${buildQuery(params)}`,
  )
}

export function listReceivedConnections(params: {
  status?: ConnectionStatus | ''
  search?: string
} = {}): Promise<ConnectionRecord[]> {
  return connectionRequest<ConnectionRecord[]>(
    `/api/connections/received${buildQuery(params)}`,
  )
}

export function getConnectionDetail(connectionId: number): Promise<ConnectionRecord> {
  return connectionRequest<ConnectionRecord>(`/api/connections/${connectionId}`)
}

export function acceptConnection(
  connectionId: number,
  message?: string,
): Promise<ConnectionRecord> {
  return connectionRequest<ConnectionRecord>(`/api/connections/${connectionId}/accept`, {
    method: 'POST',
    body: message?.trim() ? { message: message.trim() } : {},
  })
}

export function rejectConnection(
  connectionId: number,
  message?: string,
): Promise<ConnectionRecord> {
  return connectionRequest<ConnectionRecord>(`/api/connections/${connectionId}/reject`, {
    method: 'POST',
    body: message?.trim() ? { message: message.trim() } : {},
  })
}

export function cancelConnection(connectionId: number): Promise<ConnectionRecord> {
  return connectionRequest<ConnectionRecord>(`/api/connections/${connectionId}/cancel`, {
    method: 'POST',
  })
}

export function deactivateConnection(
  connectionId: number,
  message?: string,
): Promise<ConnectionRecord> {
  return connectionRequest<ConnectionRecord>(`/api/connections/${connectionId}/deactivate`, {
    method: 'POST',
    body: message?.trim() ? { message: message.trim() } : {},
  })
}

export function formatConnectionStatus(status: ConnectionStatus | null | undefined): string {
  switch (status) {
    case 'PENDING':
      return 'Pending'
    case 'ACCEPTED':
      return 'Accepted'
    case 'REJECTED':
      return 'Rejected'
    case 'CANCELLED':
      return 'Cancelled'
    case 'INACTIVE':
      return 'Inactive'
    default:
      return 'Not Connected'
  }
}

export function splitCsvValues(value: string | null | undefined): string[] {
  if (!value) return []
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function formatTimestamp(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
