
import {
  dashboardPathForRole,
  getAuthSession,
} from '../api/client'

export type ProtectedRole = 'HR' | 'TPO'

export function guardPageForRole(requiredRole: ProtectedRole): boolean {
  const session = getAuthSession()

  if (!session) {
    window.location.replace('/login')
    return false
  }

  if (session.role.toUpperCase() !== requiredRole) {
    const dashboard = dashboardPathForRole(session.role)

    if (dashboard) {
      window.location.replace(dashboard)
    } else {
      window.location.replace('/unauthorized')
    }

    return false
  }

  return true
}
