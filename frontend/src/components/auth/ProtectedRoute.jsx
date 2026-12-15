
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-600">
          Checking authentication...
        </p>
      </div>
    )
  }

  // Redirect users who are not logged in.
  if (!user) {
    return <Navigate to="/" replace />
  }

  // Prevent access to another role's dashboard.
  if (
    allowedRoles &&
    !allowedRoles.includes(user.role)
  ) {
    const dashboardRoutes = {
      PLATFORM_ADMIN: '/admin/dashboard',
      TPO: '/tpo/dashboard',
      HR: '/hr/dashboard',
      STUDENT: '/student/dashboard',
    }

    return (
      <Navigate
        to={dashboardRoutes[user.role] || '/'}
        replace
      />
    )
  }

  return children
}

export default ProtectedRoute
