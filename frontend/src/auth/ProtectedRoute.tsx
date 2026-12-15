import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import type { AuthUser } from './types'

export default function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode
  roles?: AuthUser['role'][]
}) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />
  }
  return children
}
