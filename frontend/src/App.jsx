import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom'
import VerifyEmail from './pages/auth/VerifyEmail'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'

import { AuthProvider, useAuth } from './context/AuthContext'

import ProtectedRoute from './components/auth/ProtectedRoute'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import { HubHeader, HubFooter } from './pages/Hub'
import { menus } from './pages/navigation'
import './pages/HubFrame.css'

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

  const resources = user.role === 'TPO' ? menus.Institutions : menus.Features
  return (
    <div className="hub-frame">
      <div className="hub hub-head">
        <HubHeader photo="hub-hero.png">
          <div className="hub-caption">
            <div className="hub-caption-text">
              <h1>Welcome back, {user.full_name}</h1>
              <p>
                {user.role === 'TPO'
                  ? 'Placement office'
                  : user.role === 'HR'
                    ? 'Recruitment'
                    : 'Student'}{' '}
                dashboard
              </p>
              <a href="/?page=platform">Explore the platform</a>
            </div>
          </div>
        </HubHeader>
      </div>
      <main className="hub hub-choice">
        <div className="hub-width">
          <div className="hub-pick">
            <h2>Placement resources</h2>
            <button onClick={handleLogout}>Sign out</button>
          </div>
          <div className="hub-options">
            {resources.slice(0, 4).map((item, i) => (
              <a key={item.href} className="hub-option" href={item.href}>
                <div
                  className="hub-image"
                  style={{ backgroundPosition: i * 25 + '% 20%' }}
                />
                <div className="hub-option-copy">
                  <h3>{item.text}</h3>
                  <p>{item.description}</p>
                  <span>View details →</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </main>
      <div className="hub">
        <HubFooter />
      </div>
    </div>
  )
}

function AppRoutes() {
  const { pathname } = useLocation()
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
        path="/admin/dashboard/:section?"
        element={
          <ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}>
            <AdminDashboard key={pathname} />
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
    <HashRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </HashRouter>
  )
}

export default App
