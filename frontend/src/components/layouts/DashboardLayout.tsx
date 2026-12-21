import { Outlet } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { Workspace } from './Workspace'

export default function DashboardLayout() {
  const { user, signOut } = useAuth()
  if (!user) return null
  return (
    <Workspace name={user.fullName} role={user.role} signOut={signOut}>
      <Outlet />
    </Workspace>
  )
}
