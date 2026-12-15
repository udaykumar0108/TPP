import { logout } from '../api/client'

type LogoutButtonProps = {
  className: string
}

function LogoutButton({ className }: LogoutButtonProps) {
  return (
    <button type="button" className={className} onClick={logout}>
      Log out
    </button>
  )
}

export default LogoutButton
