
import React from 'react'
import ReactDOM from 'react-dom/client'
import { guardPageForRole } from './auth/pageGuard'
import RecruiterManagement from './pages/RecruiterManagement'
import './index.css'

if (guardPageForRole('HR')) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <RecruiterManagement />
    </React.StrictMode>
  )
}
