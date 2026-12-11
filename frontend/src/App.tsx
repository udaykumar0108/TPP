
import { BrowserRouter, Routes, Route } from 'react-router-dom'

// Existing Module 4
import TPORegistration from './pages/TPORegistration'
import CollegeDirectory from './modules/connections/pages/CollegeDirectory'
import CollegeDetails from './modules/connections/pages/CollegeDetails'
import SendConnectionRequest from './modules/connections/pages/SendConnectionRequest'
import SentRequests from './modules/connections/pages/SentRequests'
import ReceivedRequests from './modules/connections/pages/ReceivedRequests'
import CompanyDirectory from './modules/connections/pages/CompanyDirectory'
import CompanyDetails from './modules/connections/pages/CompanyDetails'
import ConnectionsLayout from './layouts/ConnectionsLayout'

// Module 5 Layout
import JobsLayout from './layouts/JobsLayout'

// Module 5 Pages
import HRJobDashboard from './modules/jobs/pages/HRJobDashboard'
import CreateJob from './modules/jobs/pages/CreateJob'
import EditJob from './modules/jobs/pages/EditJob'
import JobList from './modules/jobs/pages/JobList'
import JobDetails from './modules/jobs/pages/JobDetails'
import PublishConfirmation from './modules/jobs/pages/PublishConfirmation'
import StudentJobDiscovery from './modules/jobs/pages/StudentJobDiscovery'
import StudentJobDetails from './modules/jobs/pages/StudentJobDetails'
import JobSearch from './modules/jobs/pages/JobSearch'
import EligibleJobs from './modules/jobs/pages/EligibleJobs'
import JobApplicants from './modules/jobs/pages/JobApplicants'
import TPOJobView from './modules/jobs/pages/TPOJobView'

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Main Registration */}
        <Route path="/" element={<TPORegistration />} />

        {/* Module 4 - College HR Connections */}
        <Route element={<ConnectionsLayout />}>
          <Route path="/colleges" element={<CollegeDirectory />} />
          <Route path="/colleges/details" element={<CollegeDetails />} />
          <Route path="/colleges/send-request" element={<SendConnectionRequest />} />
          <Route path="/connections/sent" element={<SentRequests />} />
          <Route path="/connections/received" element={<ReceivedRequests />} />
          <Route path="/companies" element={<CompanyDirectory />} />
          <Route path="/companies/details" element={<CompanyDetails />} />
        </Route>

        {/* Module 5 - Job Management and Discovery */}
        <Route path="/jobs" element={<JobsLayout />}>
          <Route index element={<HRJobDashboard />} />
          <Route path="dashboard" element={<HRJobDashboard />} />
          <Route path="create" element={<CreateJob />} />
          <Route path="edit" element={<EditJob />} />
          <Route path="list" element={<JobList />} />
          <Route path="details" element={<JobDetails />} />
          <Route path="publish-confirmation" element={<PublishConfirmation />} />
          <Route path="discover" element={<StudentJobDiscovery />} />
          <Route path="student-details" element={<StudentJobDetails />} />
          <Route path="search" element={<JobSearch />} />
          <Route path="eligible" element={<EligibleJobs />} />
          <Route path="applicants" element={<JobApplicants />} />

          {/* TPO Job View */}
          <Route path="tpo-view" element={<TPOJobView />} />
        </Route>

      </Routes>
    </BrowserRouter>
  )
}

export default App
