import { useEffect, useMemo, useState } from 'react'
import { AuthContext } from './context'
import { clearSession, getRefreshToken, readSession, saveSession } from './session'
import type { AuthContextValue, AuthUser } from './types'
import { apiFetch, refreshSession } from '../services/api'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readSession)

  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener('tpp:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('tpp:unauthorized', handleUnauthorized)
  }, [])

  useEffect(() => {
    if (!user) return
    let remaining = 0
    try {
      const session = JSON.parse(sessionStorage.getItem('tpp-auth-session') ?? '{}') as { expiresAt?: number }
      remaining = (session.expiresAt ?? 0) - Date.now()
    } catch {
      remaining = 0
    }
    const timeout = window.setTimeout(() => {
      void refreshSession().then((session) => {
        if (session) setUser(session.user)
        else setUser(null)
      })
    }, Math.max(remaining - 30_000, 0))
    return () => window.clearTimeout(timeout)
  }, [user])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    setSession: (token) => {
      saveSession(token)
      setUser(token.user)
    },
    signOut: async () => {
      const refreshToken = getRefreshToken()
      try {
        if (refreshToken) {
          await apiFetch('/api/auth/logout', {
            method: 'POST',
            body: JSON.stringify({ refreshToken }),
          })
        }
      } catch {
        // Always clear the local session even when the server cannot be reached.
      } finally {
        clearSession()
        setUser(null)
      }
    },
  }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
