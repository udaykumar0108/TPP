import { useEffect, useState } from 'react'
import { apiFetch } from '../services/api'

type Notification = {
  id: number
  title: string
  message: string
  type: string
  linkedType: string | null
  linkedId: number | null
  isRead: boolean
  createdAt: string
}

export default function Notifications() {
  const [items, setItems] = useState<Notification[]>([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [records, count] = await Promise.all([
        apiFetch<{ items: Array<{
          id: number
          title: string
          message: string
          notification_type: string
          link_type: string | null
          link_id: number | null
          read_at: string | null
          created_at: string
        }> }>('/api/notifications'),
        apiFetch<{ count: number }>('/api/notifications/unread-count'),
      ])
      setItems(records.items.map((item) => ({
        id: item.id,
        title: item.title,
        message: item.message,
        type: item.notification_type,
        linkedType: item.link_type,
        linkedId: item.link_id,
        isRead: item.read_at !== null,
        createdAt: item.created_at,
      })))
      setUnread(count.count)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load notifications')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function markRead(id: number) {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' })
    await load()
  }

  async function markAllRead() {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' })
    await load()
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-slate-600">{unread} unread notification{unread === 1 ? '' : 's'}</p>
        </div>
        <button type="button" disabled={unread === 0} onClick={() => void markAllRead()} className="rounded-lg border border-blue-200 px-4 py-2 font-semibold text-blue-800 disabled:opacity-50">
          Mark all read
        </button>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {loading && <p>Loading notifications...</p>}
      {!loading && items.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">You have no notifications.</p>}
      <div className="space-y-3">
        {items.map((item) => (
          <article key={item.id} className={`rounded-xl border p-4 ${item.isRead ? 'border-slate-200 bg-white' : 'border-blue-200 bg-blue-50'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{item.message}</p>
              </div>
              {!item.isRead && (
                <button type="button" onClick={() => void markRead(item.id)} className="text-sm font-semibold text-blue-700">
                  Mark read
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
