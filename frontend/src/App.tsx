
import { useEffect } from 'react'

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import DashboardLayout from './components/layouts/DashboardLayout'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import TPORegistration from './pages/TPORegistration'
import CollegeProfile from './pages/tpo/CollegeProfile'
import PlacementTeam from './pages/tpo/PlacementTeam'
import StudentManagement from './pages/tpo/StudentManagement'
import CollegeJobsAndPlacements from './pages/tpo/CollegeJobsAndPlacements'
import StudentProfile from './pages/student/StudentProfile'
import EventsManagement from './pages/events/EventsManagement'
import CareersManagement from './pages/careers/CareersManagement'
import JobOpportunities from './pages/student/JobOpportunities'
import StudentRegistration from './pages/student/StudentRegistration'
import HRRegistration from './pages/HRRegistration'
import CompanyVerification from './pages/CompanyVerification'
import AccountRecovery from './pages/AccountRecovery'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminSettings from './pages/admin/AdminSettings'
import AdminVerificationQueue from './pages/admin/AdminVerificationQueue'
import ProtectedRoute from './auth/ProtectedRoute'
import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'
import Register from './pages/Register'
import StudentEvents from './pages/student/StudentEvents'
import Notifications from './pages/Notifications'
import Participations from './pages/student/Participations'
import StudentInterviews from './pages/student/StudentInterviews'

// Displays a temporary page for modules that have not been implemented yet.
function ModulePlaceholder({
  title,
  description = 'This module will be developed in the next steps.',
}: {
  title: string
  description?: string
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-8">
      <h2 className="text-xl font-bold text-slate-800">{title}</h2>
      <p className="text-slate-500 mt-2">{description}</p>
    </div>
  )
}

// Redirect HR users to the standalone HR portal.
function HRPortalRedirect() {
  useEffect(() => {
    window.location.replace('/hr-dashboard.html')
  }, [])

  return null
}

// Redirect users according to their role.
function HomeRedirect() {
  const { user } = useAuth()

  if (user?.role === 'HR') {
    return <HRPortalRedirect />
  }

  return (
    <Navigate
      to={user?.role === 'PlatformAdmin' ? '/admin' : '/dashboard'}
      replace
    />
  )
}

// Prevent HR users from seeing the generic dashboard.
function RoleDashboard() {
  const { user } = useAuth()

  if (user?.role === 'HR') {
    return <HRPortalRedirect />
  }

  return <Dashboard />
}

// Defines the application's routes and wraps dashboard pages in the shared layout.
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/tpo/register" element={<TPORegistration />} />
          <Route path="/student/register" element={<StudentRegistration />} />
          <Route path="/hr/register" element={<HRRegistration />} />

          <Route
            path="/verify-email"
            element={<AccountRecovery mode="verify" />}
          />

          <Route
            path="/forgot-password"
            element={<AccountRecovery mode="forgot" />}
          />

          <Route
            path="/reset-password"
            element={<AccountRecovery mode="reset" />}
          />

          <Route
            path="/hr/company-verification"
            element={
              <ProtectedRoute roles={['HR']}>
                <CompanyVerification />
              </ProtectedRoute>
            }
          />

          <Route
            path="/unauthorized"
            element={
              <div className="p-8 text-center text-slate-700">
                You do not have permission to access this page.
              </div>
            }
          />

          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>

            <Route path="/" element={<HomeRedirect />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student']}>
                  <RoleDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/colleges"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminVerificationQueue kind="colleges" />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/companies"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminVerificationQueue kind="companies" />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminSettings />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/placement-team"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <PlacementTeam />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/college-jobs"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <CollegeJobsAndPlacements />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/hr-connections"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <ModulePlaceholder
                    title="HR Connections"
                    description="This workflow needs HR/company registration, verified company profiles, and a connection-request API. Those backend modules are not present, so no fake connection actions are offered."
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/college"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <CollegeProfile />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/students"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <StudentManagement />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/jobs"
              element={
                <ProtectedRoute roles={['Student']}>
                  <JobOpportunities />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/events"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentEvents />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/participations"
              element={
                <ProtectedRoute roles={['Student']}>
                  <Participations />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/interviews"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentInterviews />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/profile"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentProfile />
                </ProtectedRoute>
              }
            />

            <Route
              path="/events"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <EventsManagement />
                </ProtectedRoute>
              }
            />

            <Route
              path="/careers"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <CareersManagement />
                </ProtectedRoute>
              }
            />

            <Route
              path="/notifications"
              element={<Notifications />}
            />

          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
