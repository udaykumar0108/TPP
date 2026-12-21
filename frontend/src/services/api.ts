import { clearSession, getAccessToken, getRefreshToken, saveSession } from '../auth/session'
import type { AuthToken } from '../auth/types'
import { API_BASE_URL } from '../config/apiBase'

const PUBLIC_AUTH_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/token',
  '/api/auth/register',
  '/api/auth/register/hr',
  '/api/auth/refresh',
  '/api/auth/verify-email',
  '/api/auth/resend-verification',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/v1/auth/register/tpo',
  '/api/v1/auth/register/student',
  '/api/v1/auth/verify-email',
  '/api/v1/auth/resend-verification',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/providers/register',
])
let refreshRequest: Promise<AuthToken | null> | null = null

export async function refreshSession(): Promise<AuthToken | null> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return null
  if (!refreshRequest) {
    refreshRequest = fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (response) => {
        if (!response.ok) return null
        const session = await response.json() as AuthToken
        saveSession(session)
        return session
      })
      .catch(() => null)
      .finally(() => {
        refreshRequest = null
      })
  }
  const result = await refreshRequest
  if (!result) clearSession()
  return result
}

async function fetchApiResponse(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string,
  retried = false,
): Promise<Response> {
  const headers = new Headers(options.headers)
  const token = tokenOverride ?? getAccessToken()
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (
    response.status === 401 &&
    !retried &&
    !PUBLIC_AUTH_PATHS.has(path)
  ) {
    const refreshed = await refreshSession()
    if (refreshed) {
      return fetchApiResponse(path, options, refreshed.accessToken, true)
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !PUBLIC_AUTH_PATHS.has(path)) {
      clearSession()
    }
    let detail = `Request failed (${response.status})`
    try {
      const body = await response.json() as { detail?: unknown }
      if (typeof body.detail === 'string') detail = body.detail
      else if (Array.isArray(body.detail)) {
        // FastAPI returns one entry per invalid field. Never display the input value.
        const messages = body.detail.flatMap(issue => {
          if (typeof issue?.msg !== 'string') return []
          const field = Array.isArray(issue.loc) ? issue.loc.at(-1) : null
          const label = typeof field === 'string' && field !== 'body'
            ? field.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2')
                .toLowerCase().replace(/^./, c => c.toUpperCase())
            : ''
          const message = issue.msg.replace(/^Value error, /, '')
          return [label ? `${label}: ${message}` : message]
        })
        if (messages.length) detail = messages.join(' • ')
      }
    } catch {
      // Keep the HTTP status fallback when the server has no JSON response.
    }
    throw new Error(detail)
  }
  return response
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetchApiResponse(path, options)
  if (response.status === 204) {
    return undefined as T
  }
  return response.json() as Promise<T>
}

export async function apiFetchPage<T>(
  path: string,
  options: RequestInit = {},
): Promise<{ items: T; total: number }> {
  const response = await fetchApiResponse(path, options)
  const items = await response.json() as T
  const totalHeader = response.headers.get('X-Total-Count')
  return {
    items,
    total: totalHeader === null ? (Array.isArray(items) ? items.length : 0) : Number(totalHeader),
  }
}

export async function apiUpload<T>(
  path: string,
  file: File,
  token?: string,
): Promise<T> {
  const form = new FormData()
  form.append('file', file)
  const response = await fetchApiResponse(
    path,
    { method: 'PUT', body: form },
    token,
  )
  return response.json() as Promise<T>
}

export async function apiFetchBlob(path: string): Promise<Blob> {
  const response = await fetchApiResponse(path)
  return response.blob()
}
