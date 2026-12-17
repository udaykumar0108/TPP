

import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import AcademicProjects from './pages/AcademicProjects'
import TrainingManagement from './pages/TrainingManagement'
import CareerGuidance from './pages/CareerGuidance'
import OverseasEducation from './pages/OverseasEducation'

import DashboardLayout from './components/layouts/DashboardLayout'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login.tsx'
import TPORegistration from './pages/TPORegistration.tsx'
import CollegeProfile from './pages/tpo/CollegeProfile'
import PlacementTeam from './pages/tpo/PlacementTeam'
import StudentManagement from './pages/tpo/StudentManagement'
import CollegeJobsAndPlacements from './pages/tpo/CollegeJobsAndPlacements'
import HRConnections from './pages/tpo/HRConnections'
import StudentProfile from './pages/student/StudentProfile'
import EventsManagement from './pages/events/EventsManagement'

import CreateJob from './modules/jobs/pages/CreateJob'
import EditJob from './modules/jobs/pages/EditJob'
import EligibleJobs from './modules/jobs/pages/EligibleJobs'
import HRJobDashboard from './modules/jobs/pages/HRJobDashboard'
import JobApplicants from './modules/jobs/pages/JobApplicants'
import JobDetails from './modules/jobs/pages/JobDetails'
import JobList from './modules/jobs/pages/JobList'
import JobSearch from './modules/jobs/pages/JobSearch'
import PublishConfirmation from './modules/jobs/pages/PublishConfirmation'
import StudentJobDetails from './modules/jobs/pages/StudentJobDetails'
import StudentJobDiscovery from './modules/jobs/pages/StudentJobDiscovery'
import TPOJobView from './modules/jobs/pages/TPOJobView'

import StudentRegistration from './pages/student/StudentRegistration.tsx'
import HRRegistration from './pages/HRRegistration.tsx'
import CompanyVerification from './pages/CompanyVerification.tsx'
import AccountRecovery from './pages/AccountRecovery.tsx'
import AdminDashboard from './pages/admin/AdminDashboard.tsx'
import AdminSettings from './pages/admin/AdminSettings.tsx'
import AdminVerificationQueue from './pages/admin/AdminVerificationQueue.tsx'

import ProtectedRoute from './auth/ProtectedRoute'
import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'

import Register from './pages/Register'
import StudentEvents from './pages/student/StudentEvents'
import Notifications from './pages/Notifications'

import LiveProjectList from './pages/liveProjects/LiveProjectList'
import LiveProjectForm from './pages/liveProjects/LiveProjectForm'
import LiveProjectDetails from './pages/liveProjects/LiveProjectDetails'
import LiveProjectApplications from './pages/liveProjects/LiveProjectApplications'
import LiveProjectWorkspace from './pages/liveProjects/LiveProjectWorkspace'
import ProviderRegistration from './pages/provider/ProviderRegistration'
import ProviderDashboard from './pages/provider/ProviderDashboard'
import ProviderProfile from './pages/provider/ProviderProfile'
import ProviderVerificationStatus from './pages/provider/ProviderVerificationStatus'
import EditProviderDetails from './pages/provider/EditProviderDetails'
import ProviderOpportunities from './pages/provider/ProviderOpportunities'
import AdminProvidersQueue from './pages/admin/AdminProvidersQueue'
import AdminProviderDetail from './pages/admin/AdminProviderDetail'

import HRInternshipDashboard from './modules/internships/pages/HRInternshipDashboard'
import CreateInternship from './modules/internships/pages/CreateInternship'
import EditInternship from './modules/internships/pages/EditInternship'
import InternshipDetails from './modules/internships/pages/InternshipDetails'
import InternshipApplicants from './modules/internships/pages/InternshipApplicants'
import StudentInternshipDiscovery from './modules/internships/pages/StudentInternshipDiscovery'
import StudentInternshipDetails from './modules/internships/pages/StudentInternshipDetails'
import MyInternshipApplications from './modules/internships/pages/MyInternshipApplications'

type ActiveModule = 'projects' | 'training' | 'career' | 'overseas'

// Modules 16, 18, 19 and 21 navigation
function NewModulesDashboard() {
  const [activeModule, setActiveModule] =
    useState<ActiveModule>('projects')

  const menuItems = [
    { id: 'projects', label: 'Academic Projects', icon: '💻' },
    { id: 'training', label: 'Training Management', icon: '📚' },
    { id: 'career', label: 'Career Guidance', icon: '🎯' },
    { id: 'overseas', label: 'Overseas Education', icon: '🌍' },
  ] as const

  return (
    <div className="min-h-screen flex bg-slate-100">
      <aside className="w-64 min-h-screen bg-blue-950 text-white shadow-lg flex flex-col shrink-0">
        <div className="px-6 py-7 border-b border-blue-900">
          <h1 className="text-2xl font-bold tracking-wide">TPP</h1>
          <p className="text-sm text-blue-200 mt-1">
            Training & Placement Portal
          </p>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveModule(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all ${
                activeModule === item.id
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-blue-100 hover:bg-blue-900 hover:text-white'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="px-5 py-5 border-t border-blue-900 text-xs text-blue-300">
          © 2026 TPP Platform
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-x-hidden">
        {activeModule === 'projects' && <AcademicProjects />}
        {activeModule === 'training' && <TrainingManagement />}
        {activeModule === 'career' && <CareerGuidance />}
        {activeModule === 'overseas' && <OverseasEducation />}
      </main>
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
    if (user.accountStatus === 'PendingVerification') {
      return <Navigate to="/hr/company-verification" replace />
    }
    return <HRPortalRedirect />
  }

  if (user?.role === 'Provider') {
    return <Navigate to="/provider/dashboard" replace />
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
    if (user.accountStatus === 'PendingVerification') {
      return <Navigate to="/hr/company-verification" replace />
    }
    return <HRPortalRedirect />
  }

  return <Dashboard />
}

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
          <Route path="/provider/register" element={<ProviderRegistration />} />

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

          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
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
              path="/admin/providers"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminProvidersQueue />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/providers/:providerId"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminProviderDetail />
                </ProtectedRoute>
              }
            />

            <Route
              path="/provider/dashboard"
              element={
                <ProtectedRoute roles={['Provider']}>
                  <ProviderDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/provider/profile"
              element={
                <ProtectedRoute roles={['Provider']}>
                  <ProviderProfile />
                </ProtectedRoute>
              }
            />

            <Route
              path="/provider/profile/edit"
              element={
                <ProtectedRoute roles={['Provider']}>
                  <EditProviderDetails />
                </ProtectedRoute>
              }
            />

            <Route
              path="/provider/verification"
              element={
                <ProtectedRoute roles={['Provider']}>
                  <ProviderVerificationStatus />
                </ProtectedRoute>
              }
            />

            <Route
              path="/provider/opportunities"
              element={
                <ProtectedRoute roles={['Provider']}>
                  <ProviderOpportunities />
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
                  <HRConnections />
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
                  <StudentJobDiscovery />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/jobs/search"
              element={
                <ProtectedRoute roles={['Student']}>
                  <JobSearch />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/jobs/eligible"
              element={
                <ProtectedRoute roles={['Student']}>
                  <EligibleJobs />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/jobs/:jobId"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentJobDetails />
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
                  <HRJobDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobList />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/dashboard"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <HRJobDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/list"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobList />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/create"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <CreateJob />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/tpo-view"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <TPOJobView />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/edit"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <EditJob />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/:jobId/edit"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <EditJob />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/published"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <PublishConfirmation />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/:jobId/published"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <PublishConfirmation />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/applicants"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobApplicants />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/:jobId/applicants"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobApplicants />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/details"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobDetails />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/:jobId"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobDetails />
                </ProtectedRoute>
              }
            />

            <Route
              path="/notifications"
              element={<Notifications />}
            />

            {/* Modules 16, 18, 19 and 21 */}
            <Route
              path="/new-modules"
              element={
                <ProtectedRoute roles={['TPO', 'Student']}>
                  <NewModulesDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectList />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/create"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'PlatformAdmin']}>
                  <LiveProjectForm />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/edit"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'PlatformAdmin']}>
                  <LiveProjectForm />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/applications"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'PlatformAdmin']}>
                  <LiveProjectApplications />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/team"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'PlatformAdmin']}>
                  <LiveProjectApplications />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/workspace"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/tasks"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/progress"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/deliverables"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/review"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectDetails />
                </ProtectedRoute>
              }
            />

            {/* Module 15 - Internship Management */}
            <Route
              path="/internships/hr"
              element={
                <ProtectedRoute roles={['HR']}>
                  <HRInternshipDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/internships/create"
              element={
                <ProtectedRoute roles={['HR']}>
                  <CreateInternship />
                </ProtectedRoute>
              }
            />

            <Route
              path="/internships/:id/edit"
              element={
                <ProtectedRoute roles={['HR']}>
                  <EditInternship />
                </ProtectedRoute>
              }
            />

            <Route
              path="/internships/:id/applicants"
              element={
                <ProtectedRoute roles={['HR']}>
                  <InternshipApplicants />
                </ProtectedRoute>
              }
            />

            <Route
              path="/internships/:id"
              element={
                <ProtectedRoute roles={['HR']}>
                  <InternshipDetails />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/internships"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentInternshipDiscovery />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/internships/applications"
              element={
                <ProtectedRoute roles={['Student']}>
                  <MyInternshipApplications />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/internships/:id"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentInternshipDetails />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
