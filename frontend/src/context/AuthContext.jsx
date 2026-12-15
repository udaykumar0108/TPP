
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import {
  loginUser,
  getCurrentUser,
  logoutUser,
} from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Clear all locally stored authentication data.
  const clearSession = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    setUser(null)
  }

  // Restore the session when the browser refreshes.
  useEffect(() => {
    const restoreSession = async () => {
      const accessToken = localStorage.getItem('access_token')
      const refreshToken = localStorage.getItem('refresh_token')

      if (!accessToken && !refreshToken) {
        setLoading(false)
        return
      }

      try {
        const currentUser = await getCurrentUser()
        setUser(currentUser)
      } catch (error) {
        clearSession()
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
  }, [])

  // Login and save both tokens.
  const login = async (email, password) => {
    setLoading(true)

    try {
      const data = await loginUser({
        email,
        password,
      })

      localStorage.setItem(
        'access_token',
        data.access_token
      )

      localStorage.setItem(
        'refresh_token',
        data.refresh_token
      )

      const currentUser = await getCurrentUser()

      setUser(currentUser)

      return currentUser

    } catch (error) {
      clearSession()
      throw error

    } finally {
      setLoading(false)
    }
  }

  // Logout from backend and clear local session.
  const logout = async () => {
    const refreshToken = localStorage.getItem('refresh_token')

    try {
      if (refreshToken) {
        await logoutUser(refreshToken)
      }
    } finally {
      clearSession()
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    )
  }

  return context
}
