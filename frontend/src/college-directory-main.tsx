import React from 'react'
import ReactDOM from 'react-dom/client'
import { guardPageForRole } from './auth/pageGuard'
import CollegeDirectory from './pages/CollegeDirectory'
import './index.css'

if (guardPageForRole('HR')) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <CollegeDirectory />
    </React.StrictMode>,
  )
}
