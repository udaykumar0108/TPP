import { API_BASE_URL } from '../config/apiBase'

const SESSION_KEY = 'tpp.auth.session'

export type AuthSession = {
  access_token: string
  token_type: string
  role: string
  full_name: string
}

type JsonRequestOptions = Omit<RequestInit, 'body'> & {
  auth?: boolean
  body?: unknown
}

export class ApiError extends Error {
  status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function getStoredSession(): AuthSession | null {
  try {
    const localSession = window.localStorage.getItem(SESSION_KEY)
    const session = localSession ?? window.sessionStorage.getItem(SESSION_KEY)
    if (!session) return null

    const parsed: unknown = JSON.parse(session)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'access_token' in parsed &&
      typeof parsed.access_token === 'string' &&
      'role' in parsed &&
      typeof parsed.role === 'string' &&
      'full_name' in parsed &&
      typeof parsed.full_name === 'string'
    ) {
      return parsed as AuthSession
    }

    clearAuthSession()
    return null
  } catch {
    clearAuthSession()
    return null
  }
}

function isExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1]
    if (!payload) return true

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(base64)) as { exp?: number }
    return typeof decoded.exp !== 'number' || decoded.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

function expireSession(): void {
  clearAuthSession()
  window.location.replace('/login.html?reason=expired')
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === 'object' && data !== null && 'detail' in data) {
    const detail = data.detail
    if (typeof detail === 'string') return detail
  }

  return fallback
}

export function getAuthSession(): AuthSession | null {
  const session = getStoredSession()

  if (session && isExpired(session.access_token)) {
    clearAuthSession()
    return null
  }

  return session
}

export function clearAuthSession(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem('tpp-auth-session')
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}

export function logout(): void {
  clearAuthSession()
  window.location.replace('/login.html?reason=logout')
}

export function dashboardPathForRole(role: string): string | null {
  switch (role.toUpperCase()) {
    case 'HR':
      return '/hr-dashboard.html'
    case 'TPO':
      return '/tpo-dashboard.html'
    default:
      return null
  }
}

export async function authenticate(
  email: string,
  password: string,
  rememberMe: boolean,
): Promise<AuthSession> {
  const session = await requestJson<AuthSession>('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  })

  if (!session.access_token || !dashboardPathForRole(session.role)) {
    throw new ApiError('This account role is not supported by the portal.')
  }

  try {
    const storage = rememberMe ? window.localStorage : window.sessionStorage
    const otherStorage = rememberMe ? window.sessionStorage : window.localStorage
    otherStorage.removeItem(SESSION_KEY)
    storage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    throw new ApiError('Your browser could not save the sign-in session.')
  }

  return session
}

export async function requestJson<T>(
  path: string,
  options: JsonRequestOptions = {},
): Promise<T> {
  const { auth = true, body, headers: requestHeaders, ...requestOptions } = options
  const session = auth ? getStoredSession() : null

  if (session && isExpired(session.access_token)) {
    expireSession()
    throw new ApiError('Your session expired. Please sign in again.', 401)
  }

  const headers = new Headers(requestHeaders)
  const isFormData = body instanceof FormData
  if (body !== undefined && !isFormData) {
    headers.set('Content-Type', 'application/json')
  }
  if (session) {
    headers.set('Authorization', `Bearer ${session.access_token}`)
  }

  let response: Response
  try {
    const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
    response = await fetch(url, {
      ...requestOptions,
      headers,
      body: body === undefined
        ? undefined
        : isFormData
          ? body
          : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      'Unable to reach the TPP API. Check your connection and VITE_API_BASE_URL.',
    )
  }

  if (response.status === 204) return undefined as T

  const contentType = response.headers.get('content-type') || ''
  const data: unknown = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text()

  if (!response.ok) {
    if (response.status === 401 && session) {
      expireSession()
      throw new ApiError('Your session expired. Please sign in again.', 401)
    }

    throw new ApiError(
      getErrorMessage(data, `Request failed with status ${response.status}.`),
      response.status,
    )
  }

  return data as T
}
