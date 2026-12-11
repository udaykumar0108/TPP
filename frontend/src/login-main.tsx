import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Login from './pages/Member4Login'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Login />
  </StrictMode>,
)

