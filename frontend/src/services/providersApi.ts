import { apiFetch, apiFetchBlob, apiFetchPage, apiUpload } from './api'

export type ProviderStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'NEEDS_CORRECTION'
  | 'SUSPENDED'
  | 'DISABLED'

export type ProviderOpportunityStatus = 'Draft' | 'Published' | 'Closed'
export type ProviderOpportunityMode = 'Online' | 'Offline' | 'Hybrid'

export interface ProviderVerificationHistory {
  id: number
  providerId: number
  adminUserId: number
  adminName: string
  action: string
  previousStatus: string | null
  newStatus: string
  notes: string | null
  createdAt: string
}

export interface Provider {
  id: number
  organizationName: string
  email: string
  phone: string
  website: string | null
  providerType: string
  categories: string[]
  address: string
  city: string | null
  state: string | null
  country: string | null
  description: string | null
  verificationDocumentFileName: string | null
  verificationDocumentSizeBytes: number | null
  status: ProviderStatus
  createdAt: string
  updatedAt: string
  latestReviewNotes: string | null
}

export interface ProviderDetail extends Provider {
  verificationHistory: ProviderVerificationHistory[]
  opportunitiesCount: number
  publishedOpportunitiesCount: number
}

export interface ProviderRegistrationInput {
  fullName: string
  organizationName: string
  email: string
  contactEmail?: string
  phone: string
  password: string
  website?: string
  providerType: string
  categories: string[]
  address: string
  city?: string
  state?: string
  country?: string
  description?: string
}

export interface ProviderUpdateInput {
  organizationName?: string
  phone?: string
  website?: string | null
  providerType?: string
  categories?: string[]
  address?: string
  city?: string | null
  state?: string | null
  country?: string | null
  description?: string | null
  resubmit?: boolean
}

export interface ProviderOpportunity {
  id: number
  providerId: number
  providerName: string
  createdByUserId: number
  title: string
  category: string
  location: string | null
  mode: ProviderOpportunityMode
  description: string
  eligibility: string | null
  deadline: string | null
  status: ProviderOpportunityStatus
  participantsCount: number
  participationStatus?: string | null
  createdAt: string
  updatedAt: string
}

export interface ProviderOpportunityInput {
  title: string
  category: string
  location?: string | null
  mode: ProviderOpportunityMode
  description: string
  eligibility?: string | null
  deadline?: string | null
  status: ProviderOpportunityStatus
}

export interface ProviderParticipant {
  id: number
  opportunityId: number
  opportunityTitle: string
  studentId: number
  studentName: string
  studentEmail: string
  studentBranch: string | null
  collegeName: string | null
  status: 'Registered' | 'Attended' | 'Completed' | 'Cancelled'
  attended: boolean
  registeredAt: string
  completedAt: string | null
  certificateReference: string | null
}

export const PROVIDER_TYPES = [
  'Training Partner',
  'Certification Body',
  'Workshop Organizer',
  'Competition / Hackathon Host',
  'Industry Bootcamp',
  'Skill Assessment Partner',
]

export const OPPORTUNITY_CATEGORIES = [
  'Workshop',
  'Certification',
  'Bootcamp',
  'Hackathon',
  'Skill Training',
  'Industry Seminar',
  'Fellowship',
]

export const PROVIDER_STATUS_META: Record<
  ProviderStatus,
  { label: string; badgeClass: string; summary: string }
> = {
  PENDING: {
    label: 'Pending Review',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    summary: 'Your registration is in the administrator review queue.',
  },
  APPROVED: {
    label: 'Approved',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    summary: 'Your organization is verified and active. You can create and publish permitted opportunities.',
  },
  REJECTED: {
    label: 'Rejected',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    summary: 'Your registration was rejected by the platform administrator.',
  },
  NEEDS_CORRECTION: {
    label: 'Corrections Required',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    summary: 'Please address the administrator feedback, update your profile or PDF document, and resubmit.',
  },
  SUSPENDED: {
    label: 'Suspended',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    summary: 'Your provider account is temporarily suspended from publishing or managing opportunities.',
  },
  DISABLED: {
    label: 'Disabled',
    badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
    summary: 'This provider organization has been disabled by an administrator.',
  },
}

export function formatBytes(bytes: number | null): string {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function registerProviderAccount(payload: ProviderRegistrationInput) {
  return apiFetch<Provider>('/api/providers/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchMyProvider() {
  return apiFetch<ProviderDetail>('/api/providers/me')
}

export function updateMyProvider(payload: ProviderUpdateInput) {
  return apiFetch<ProviderDetail>('/api/providers/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function uploadMyVerificationDocument(file: File, token?: string) {
  return apiUpload<ProviderDetail>('/api/providers/me/verification-document', file, token)
}

export function downloadMyVerificationDocument() {
  return apiFetchBlob('/api/providers/me/verification-document')
}

export function listMyOpportunities(params?: {
  search?: string
  status?: ProviderOpportunityStatus | ''
  category?: string
  page?: number
  pageSize?: number
}) {
  const qs = new URLSearchParams()
  if (params?.search) qs.set('search', params.search)
  if (params?.status) qs.set('status', params.status)
  if (params?.category) qs.set('category', params.category)
  if (params?.page) qs.set('page', String(params.page))
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiFetchPage<ProviderOpportunity[]>(`/api/providers/me/opportunities${suffix}`)
}

export function createMyOpportunity(payload: ProviderOpportunityInput) {
  return apiFetch<ProviderOpportunity>('/api/providers/me/opportunities', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateMyOpportunity(
  opportunityId: number,
  payload: Partial<ProviderOpportunityInput>,
) {
  return apiFetch<ProviderOpportunity>(`/api/providers/me/opportunities/${opportunityId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteMyOpportunity(opportunityId: number) {
  return apiFetch<void>(`/api/providers/me/opportunities/${opportunityId}`, {
    method: 'DELETE',
  })
}

export function listMyParticipants(opportunityId?: number) {
  const suffix = opportunityId ? `?opportunityId=${opportunityId}` : ''
  return apiFetch<ProviderParticipant[]>(`/api/providers/me/participants${suffix}`)
}

export function updateMyParticipant(
  participationId: number,
  payload: {
    status?: ProviderParticipant['status']
    attended?: boolean
    certificateReference?: string | null
  },
) {
  return apiFetch<ProviderParticipant>(`/api/providers/me/participations/${participationId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function adminListProviders(params?: {
  search?: string
  status?: ProviderStatus | ''
  providerType?: string
  page?: number
  pageSize?: number
}) {
  const qs = new URLSearchParams()
  if (params?.search) qs.set('search', params.search)
  if (params?.status) qs.set('status', params.status)
  if (params?.providerType) qs.set('providerType', params.providerType)
  if (params?.page) qs.set('page', String(params.page))
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiFetchPage<Provider[]>(`/api/admin/providers${suffix}`)
}

export function adminGetProvider(providerId: number) {
  return apiFetch<ProviderDetail>(`/api/admin/providers/${providerId}`)
}

export function adminDownloadProviderDocument(providerId: number) {
  return apiFetchBlob(`/api/admin/providers/${providerId}/verification-document`)
}

export function adminApproveProvider(providerId: number, notes?: string) {
  return apiFetch<ProviderDetail>(`/api/admin/providers/${providerId}/approve`, {
    method: 'POST',
    body: JSON.stringify({ notes: notes?.trim() || null }),
  })
}

export function adminRejectProvider(providerId: number, notes: string) {
  return apiFetch<ProviderDetail>(`/api/admin/providers/${providerId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ notes }),
  })
}

export function adminRequestProviderCorrections(providerId: number, notes: string) {
  return apiFetch<ProviderDetail>(`/api/admin/providers/${providerId}/request-corrections`, {
    method: 'POST',
    body: JSON.stringify({ notes }),
  })
}

export function adminUpdateProviderStatus(
  providerId: number,
  status: ProviderStatus,
  notes?: string,
) {
  return apiFetch<ProviderDetail>(`/api/admin/providers/${providerId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, notes: notes?.trim() || null }),
  })
}
