import { StandaloneWorkspace } from './components/layouts/StandaloneWorkspace'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { guardPageForRole } from './auth/pageGuard'
import CompanyProfile from './pages/CompanyProfile'
import './index.css'

if (guardPageForRole('HR')) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <StandaloneWorkspace role="HR">
        <CompanyProfile />
      </StandaloneWorkspace>
    </StrictMode>,
  )
}
