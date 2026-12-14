
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from 'react-router-dom'
import VerifyEmail from './pages/auth/VerifyEmail'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'

import { AuthProvider, useAuth } from './context/AuthContext'

import ProtectedRoute from './components/auth/ProtectedRoute'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import AdminDashboard from './pages/admin/AdminDashboard'

// Temporary dashboard until individual dashboards are developed.
function RoleDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
  try {
    await logout()
  } finally {
    navigate('/', { replace: true })
  }
}

  return (
    <div className="min-h-screen bg-slate-100">

      <nav className="bg-slate-950 text-white px-8 py-5 flex justify-between items-center">
        <h1 className="text-xl font-bold">
          TPP Platform
        </h1>

        <button
          onClick={handleLogout}
          className="bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg"
        >
          Logout
        </button>
      </nav>

      <main className="max-w-6xl mx-auto p-8">

        <div className="bg-white rounded-2xl shadow-sm p-8">

          <h2 className="text-3xl font-bold text-slate-900">
            Welcome, {user?.full_name}
          </h2>

          <p className="text-slate-500 mt-3">
            You have successfully logged in to the
            Training and Placement Platform.
          </p>

          <div className="mt-8 bg-blue-50 border border-blue-100 rounded-xl p-6">

            <p className="text-sm text-blue-600 font-semibold">
              YOUR ACCOUNT ROLE
            </p>

            <h3 className="text-2xl font-bold text-blue-900 mt-2">
              {user?.role}
            </h3>

          </div>

          <p className="text-slate-500 mt-6">
            Your role-specific dashboard will be developed
            in the next implementation stage.
          </p>

        </div>

      </main>
    </div>
  )
}


function AppRoutes() {
  return (
    <Routes>

      {/* Public routes */}
      <Route path="/" element={<Login />} />

      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Platform Admin */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}>
            <AdminDashboard  />
          </ProtectedRoute>
        }
      />

      {/* TPO */}
      <Route
        path="/tpo/dashboard"
        element={
          <ProtectedRoute allowedRoles={['TPO']}>
            <RoleDashboard />
          </ProtectedRoute>
        }
      />

      {/* HR */}
      <Route
        path="/hr/dashboard"
        element={
          <ProtectedRoute allowedRoles={['HR']}>
            <RoleDashboard />
          </ProtectedRoute>
        }
      />

      {/* Student */}
      <Route
        path="/student/dashboard"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <RoleDashboard />
          </ProtectedRoute>
        }
      />

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
      

    </Routes>
  )
}


function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
