
import React from 'react'
import ReactDOM from 'react-dom/client'
import { guardPageForRole } from './auth/pageGuard'
import TPODashboard from './pages/TPODashboard'

if (guardPageForRole('TPO')) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <TPODashboard />
    </React.StrictMode>,
  )
}
