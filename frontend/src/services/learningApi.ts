import { getAccessToken } from '../auth/session'

export function learningFetch(url: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers)
  const token = getAccessToken()
  if (token) headers.set('Authorization', 'Bearer ' + token)
  return fetch(url, { ...options, headers })
}
