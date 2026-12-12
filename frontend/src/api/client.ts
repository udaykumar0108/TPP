
import {
  clearSession,
  getAccessToken,
  readSession,
} from '../auth/session'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/+$/, '')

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

export function getAuthSession(): AuthSession | null {
  const user = readSession()
  const token = getAccessToken()

  if (!user || !token) return null

  return {
    access_token: token,
    token_type: 'bearer',
    role: user.role,
    full_name: user.fullName,
  }
}

export function clearAuthSession(): void {
  clearSession()
}

export function logout(): void {
  clearSession()
  window.location.replace('/login?reason=logout')
}

export function dashboardPathForRole(role: string): string | null {
  switch (role.toUpperCase()) {
    case 'HR':
      return '/hr-dashboard.html'
    case 'TPO':
      return '/tpo-dashboard.html'
    case 'STUDENT':
      return '/dashboard'
    case 'PLATFORMADMIN':
      return '/admin'
    default:
      return null
  }
}

// Authentication is handled only by the shared TPP login.
export async function authenticate(
  _email: string,
  _password: string,
  _rememberMe: boolean,
): Promise<AuthSession> {
  throw new ApiError('Please sign in using the common TPP login.')
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === 'object' && data !== null && 'detail' in data) {
    const detail = data.detail
    if (typeof detail === 'string') return detail
  }

  return fallback
}

export async function requestJson<T>(
  path: string,
  options: JsonRequestOptions = {},
): Promise<T> {
  const { auth = true, body, headers: requestHeaders, ...requestOptions } = options
  const token = auth ? getAccessToken() : null

  if (auth && !token) {
    throw new ApiError('Your TPP session is missing. Please sign in again.', 401)
  }

  const headers = new Headers(requestHeaders)

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response

  try {
    const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
    response = await fetch(url, {
      ...requestOptions,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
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
    if (response.status === 401 && auth) {
      clearSession()
      window.location.replace('/login?reason=expired')
    }

    throw new ApiError(
      getErrorMessage(data, `Request failed with status ${response.status}.`),
      response.status,
    )
  }

  return data as T
}
