import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { getAuthSession, logout } from '../../api/client'
import type { ProtectedRole } from '../../auth/pageGuard'
import { Workspace } from './Workspace'
import '../../index.css'

export function StandaloneWorkspace({
  role,
  children,
}: {
  role: ProtectedRole
  children: ReactNode
}) {
  const session = getAuthSession()
  if (!session || session.role.toUpperCase() !== role) return null
  return (
    <BrowserRouter>
      <Workspace
        role={role}
        name={session.full_name}
        signOut={logout}
        standalone
      >
        {children}
      </Workspace>
    </BrowserRouter>
  )
}
