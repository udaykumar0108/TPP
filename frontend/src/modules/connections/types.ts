export type ConnectionStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'CANCELLED'

export interface ConnectionCompany {
  id: number
  companyName: string
  website: string
  industry: string
  recruitmentEmail: string
  companySize: string | null
  headquarters: string
  country: string
  status: string
}

export interface ConnectionCollege {
  id: number
  collegeName: string
  collegeType: string | null
  university: string | null
  website: string | null
  address: string | null
  city: string | null
  state: string | null
  departments: string | null
  graduationYears: string | null
  placementContact: string | null
  placementEmail: string | null
  placementPhone: string | null
  organizationVerificationStatus: string
}

export interface ConnectionRequest {
  id: number
  companyId: number
  collegeId: number
  initiatedByUserId: number
  message: string | null
  status: ConnectionStatus
  requestedAt: string
  decisionByUserId: number | null
  decidedAt: string | null
  cancelledAt: string | null
  company: ConnectionCompany
  college: ConnectionCollege
}

export function connectionStatusLabel(status: ConnectionStatus): string {
  return status.charAt(0) + status.slice(1).toLowerCase()
}
