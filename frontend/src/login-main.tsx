import { HubFrame } from './pages/HubFrame'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Login from './pages/Member4Login'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HubFrame route="/login">
      <Login />
    </HubFrame>
  </StrictMode>,
)
