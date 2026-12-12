
import React from 'react'
import ReactDOM from 'react-dom/client'
import { guardPageForRole } from './auth/pageGuard'
import JobApplicationManagement from './pages/JobApplicationManagement'
import './index.css'

if (guardPageForRole('HR')) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <JobApplicationManagement />
    </React.StrictMode>,
  )
}
