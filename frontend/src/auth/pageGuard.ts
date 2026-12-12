import {
  clearAuthSession,
  dashboardPathForRole,
  getAuthSession,
} from '../api/client'

export type ProtectedRole = 'HR' | 'TPO'

export function guardPageForRole(requiredRole: ProtectedRole): boolean {
  const session = getAuthSession()

  if (!session) {
    if (window.location.pathname !== '/login.html') {
      window.location.replace('/login.html')
    }
    return false
  }

  if (session.role.toUpperCase() !== requiredRole) {
    const dashboard = dashboardPathForRole(session.role)

    if (!dashboard) {
      clearAuthSession()
      window.location.replace('/login.html')
    } else if (window.location.pathname !== dashboard) {
      window.location.replace(dashboard)
    }

    return false
  }

  return true
}
