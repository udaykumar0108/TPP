
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import TPORegistration from './pages/TPORegistration'
import CollegeDirectory from './modules/connections/pages/CollegeDirectory'
import CollegeDetails from './modules/connections/pages/CollegeDetails'
import SendConnectionRequest from './modules/connections/pages/SendConnectionRequest'
import SentRequests from './modules/connections/pages/SentRequests'
import ReceivedRequests from './modules/connections/pages/ReceivedRequests'
import CompanyDirectory from './modules/connections/pages/CompanyDirectory'
import CompanyDetails from './modules/connections/pages/CompanyDetails'
import ConnectionsLayout from './layouts/ConnectionsLayout'
function App() {
  return (
    <BrowserRouter>
      
<Routes>
  <Route path="/" element={<TPORegistration />} />

  <Route element={<ConnectionsLayout />}>
    <Route path="/colleges" element={<CollegeDirectory />} />
    <Route path="/colleges/details" element={<CollegeDetails />} />
    <Route path="/colleges/send-request" element={<SendConnectionRequest />} />

    <Route path="/connections/sent" element={<SentRequests />} />
    <Route path="/connections/received" element={<ReceivedRequests />} />

    <Route path="/companies" element={<CompanyDirectory />} />
    <Route path="/companies/details" element={<CompanyDetails />} />
  </Route>
</Routes>

    </BrowserRouter>
  )
}

export default App
