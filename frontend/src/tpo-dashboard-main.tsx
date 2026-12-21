import { StandaloneWorkspace } from './components/layouts/StandaloneWorkspace'

import React from 'react'
import ReactDOM from 'react-dom/client'
import { guardPageForRole } from './auth/pageGuard'
import TPODashboard from './pages/TPODashboard'

if (guardPageForRole('TPO')) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <StandaloneWorkspace role="TPO">
        <TPODashboard />
      </StandaloneWorkspace>
    </React.StrictMode>,
  )
}
