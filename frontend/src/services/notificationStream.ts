import { getAccessToken } from '../auth/session'
import { API_BASE_URL } from '../config/apiBase'

export function subscribeToInbox(receive: (count: number) => void) {
  let stopped = false
  let socket: WebSocket | undefined
  let retry: number | undefined
  let delay = 1000
  function connect() {
    const token = getAccessToken()
    if (stopped || !token) return
    const url = new URL(API_BASE_URL + '/api/notifications/stream', window.location.href)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    const connection = new WebSocket(url)
    socket = connection
    connection.onopen = () => {
      if (stopped) connection.close()
      else connection.send(token)
    }
    connection.onmessage = (event) => {
      if (stopped || getAccessToken() !== token) return
      const state = JSON.parse(event.data)
      if (!Number.isInteger(state.count)) return
      delay = 1000
      receive(state.count)
      window.dispatchEvent(new Event('tpp:notifications-updated'))
    }
    connection.onclose = () => {
      if (!stopped) {
        retry = window.setTimeout(connect, delay)
        delay = Math.min(30000, delay * 2)
      }
    }
  }
  connect()
  return () => {
    stopped = true
    window.clearTimeout(retry)
    if (socket?.readyState === WebSocket.OPEN) socket.close()
  }
}
