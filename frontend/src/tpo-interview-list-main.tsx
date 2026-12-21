import { StandaloneWorkspace } from './components/layouts/StandaloneWorkspace'

import React from 'react'
import ReactDOM from 'react-dom/client'
import { guardPageForRole } from './auth/pageGuard'
import TPOInterviewList from './pages/TPOInterviewList'

if (guardPageForRole('TPO')) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <StandaloneWorkspace role="TPO">
        <TPOInterviewList />
      </StandaloneWorkspace>
    </React.StrictMode>,
  )
}
