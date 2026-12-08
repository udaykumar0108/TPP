
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import DashboardLayout from './components/layouts/DashboardLayout'
import Dashboard from './pages/Dashboard'
import TPORegistration from './pages/TPORegistration'
import CollegeProfile from './pages/tpo/CollegeProfile'
import PlacementTeam from './pages/tpo/PlacementTeam'
import StudentManagement from './pages/tpo/StudentManagement'
import StudentProfile from './pages/student/StudentProfile'
import EventsManagement from './pages/events/EventsManagement'
import CareersManagement from './pages/careers/CareersManagement'
import JobOpportunities from './pages/student/JobOpportunities'

// Displays a temporary page for modules that have not been implemented yet.
function ModulePlaceholder({ title }: { title: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-8">
      <h2 className="text-xl font-bold text-slate-800">{title}</h2>
      <p className="text-slate-500 mt-2">
        This module will be developed in the next steps.
      </p>
    </div>
  )
}

// Defines the application's routes and wraps dashboard pages in the shared layout.
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/tpo/register" element={<TPORegistration />} />

        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/tpo/placement-team" element={<PlacementTeam />} />

          <Route
            path="/tpo/college"
            element={<CollegeProfile />}
          />

          <Route
             path="/tpo/students"
             element={<StudentManagement />}
          />
          <Route path="/student/jobs" element={<JobOpportunities />} />

          <Route path="/student/profile" element={<StudentProfile />} />

          <Route path="/events" element={<EventsManagement />} />

          <Route path="/careers" element={<CareersManagement />} />

          <Route
            path="/notifications"
            element={<ModulePlaceholder title="Notifications" />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
