
import { useEffect } from 'react'

import { useEffect, useState } from 'react'
import type { Opportunity } from './pages/OpportunityParticipation'
import OpportunityParticipation from './pages/OpportunityParticipation'
import TPODashboard from './pages/TPODashboard'
import HRInterviewScheduling from './pages/HRInterviewScheduling'

export type ApplicationStatus = {
  [opportunityId: number]: 'Pending' | 'Approved' | 'Rejected'
}

export type ParticipationStatus = {
  [opportunityId: number]: {
    attendance: 'Not Marked' | 'Present' | 'Absent'
    completion: 'In Progress' | 'Completed'
  }
}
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
  const [activePage, setActivePage] = useState('student')
  const [registered, setRegistered] = useState<number[]>([])
  const [applicationStatuses, setApplicationStatuses] =
    useState<ApplicationStatus>({})
  const [participationStatuses, setParticipationStatuses] =
    useState<ParticipationStatus>({})
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadOpportunities = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/api/opportunities/')

        if (!response.ok) {
          throw new Error('Unable to load opportunities')
        }

        const data = await response.json()

        const formattedData: Opportunity[] = data.map((item: any) => ({
          id: item.id,
          title: item.title,
          company: item.company,
          location: item.location || 'Not specified',
          type: item.type,
          description: item.description || '',
          deadline: item.deadline,
        }))

        setOpportunities(formattedData)
      } catch (error) {
        console.error('Error loading opportunities:', error)
        alert('Could not connect to the backend. Please check whether FastAPI is running.')
      } finally {
        setLoading(false)
      }
    }

    loadOpportunities()
  }, [])

  const menuItems = [
    { id: 'student', label: 'Student Dashboard', icon: '🏠' },
    { id: 'tpo', label: 'TPO Dashboard', icon: '📊' },
    { id: 'hr-interviews', label: 'Interview Scheduling', icon: '📅' },
  ]

  return (
    <div className="min-h-screen flex bg-slate-100">
      <aside className="sticky top-0 h-screen w-64 shrink-0 bg-blue-950 text-white flex flex-col shadow-lg">
        <div className="px-6 py-6 border-b border-blue-900">
          <h1 className="text-3xl font-bold tracking-wide">TPP</h1>
          <p className="text-xs text-blue-200 mt-1">
            Training & Placement Platform
          </p>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all duration-200 ${
                activePage === item.id
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-blue-100 hover:bg-blue-900 hover:text-white'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="px-6 py-4 border-t border-blue-900">
          <p className="text-xs text-blue-200">© 2026 TPP Platform</p>
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-x-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-600">
            Loading opportunities...
          </div>
        ) : activePage === 'student' ? (
          <OpportunityParticipation
            opportunities={opportunities}
            registered={registered}
            setRegistered={setRegistered}
            applicationStatuses={applicationStatuses}
            participationStatuses={participationStatuses}
          />
        ) : activePage === 'tpo' ? (
          <TPODashboard
            opportunities={opportunities}
            setOpportunities={setOpportunities}
            registered={registered}
            applicationStatuses={applicationStatuses}
            setApplicationStatuses={setApplicationStatuses}
            participationStatuses={participationStatuses}
            setParticipationStatuses={setParticipationStatuses}
          />
        ) : activePage === 'hr-interviews' ? (
          <HRInterviewScheduling />
        ) : (
          <OpportunityParticipation
            opportunities={opportunities}
            registered={registered}
            setRegistered={setRegistered}
            applicationStatuses={applicationStatuses}
            participationStatuses={participationStatuses}
          />
        )}
      </main>
    </div>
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
              element={<ModulePlaceholder title="Notifications" />}
            />

          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
