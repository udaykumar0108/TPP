import type { AuthToken, AuthUser } from './types'

const SESSION_KEY = 'tpp-auth-session'

export function readSession(): AuthUser | null {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY)
    if (!stored) return null
    const session = JSON.parse(stored) as {
      user?: AuthUser
      expiresAt?: number
      refreshToken?: string | null
    }
    if (!session.user || !session.expiresAt || (session.expiresAt <= Date.now() && !session.refreshToken)) {
      sessionStorage.removeItem(SESSION_KEY)
      return null
    }
    return session.user
  } catch {
    sessionStorage.removeItem(SESSION_KEY)
    return null
  }
}

export function saveSession(token: AuthToken) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({
    accessToken: token.accessToken,
    refreshToken: token.refreshToken ?? null,
    user: token.user,
    expiresAt: Date.now() + token.expiresIn * 1000,
  }))
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
  window.dispatchEvent(new Event('tpp:unauthorized'))
}

export function getAccessToken(): string | null {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY)
    if (!stored) return null
    const session = JSON.parse(stored) as { accessToken?: string; expiresAt?: number }
    if (!session.accessToken || !session.expiresAt) {
      clearSession()
      return null
    }
    return session.accessToken
  } catch {
    clearSession()
    return null
  }
}

export function getRefreshToken(): string | null {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY)
    if (!stored) return null
    const session = JSON.parse(stored) as { refreshToken?: string | null }
    return session.refreshToken ?? null
  } catch {
    clearSession()
    return null
  }
}
