export type AuthUser = {
  id: number
  fullName: string
  email: string
  phone: string
  role: 'TPO' | 'HR' | 'Student' | 'PlatformAdmin'
  collegeId: number | null
  companyId?: number | null
  accountStatus?: string
  isActive?: boolean
  emailVerificationStatus?: string
}

export type AuthToken = {
  accessToken: string
  tokenType: 'bearer'
  expiresIn: number
  user: AuthUser
  refreshToken?: string | null
}

export type AuthContextValue = {
  user: AuthUser | null
  setSession: (token: AuthToken) => void
  signOut: () => void
}
