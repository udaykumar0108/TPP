
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import CompanyProfile from './pages/CompanyProfile'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CompanyProfile />
  </StrictMode>,
)
