import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../services/api'

const destinations: Record<string, string> = {
  admin_college: '/admin/colleges',
  admin_company: '/admin/companies',
  admin_provider: '/admin/providers',
  admin_user: '/admin/users',
  hr_profile: '/company-profile.html',
  hr_connection: '/college-directory.html',
  hr_job: '/careers',
  hr_job_application: '/job-application-management.html',
  hr_internship: '/internships/hr',
  hr_internship_application: '/internships/hr',
  college_profile: '/tpo/college',
  college_student: '/tpo/students',
  college_event: '/events',
  college_placement: '/tpo/college-jobs',
  college_interview: '/tpo-interview-list.html',
  tpo_connection: '/tpo/hr-connections',
  provider_listing: '/provider/opportunities',
  participation: '/provider/opportunities',
  verification: '/provider/verification',
  student_event: '/student/events',
  training: '/new-modules',
  job: '/student/jobs',
  job_application: '/student/jobs',
  internship: '/student/internships',
  internship_application: '/student/internships/applications',
  interview: '/student/interviews',
  live_project: '/live-projects',
  project_application: '/live-projects',
}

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

  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const request = useRef(0)
  const load = useCallback(async () => {
    const id = ++request.current
    setError('')
    try {
      const count = await apiFetch<{ count: number }>('/api/notifications/sync', { method: 'POST' })
      const records = await apiFetch<{ total: number; items: Array<{
          id: number
          title: string
          message: string
          notification_type: string
          link_type: string | null
          link_id: number | null
          read_at: string | null
          created_at: string
        }> }>(`/api/notifications?page=${page}`)
      if (id !== request.current) return
      setTotal(records.total)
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
      window.dispatchEvent(new CustomEvent('tpp:unread', { detail: count.count }))
    } catch (caught) {
      if (id === request.current) setError(caught instanceof Error ? caught.message : 'Unable to load notifications')
    } finally {
      if (id === request.current) setLoading(false)
    }
  }, [page])

  useEffect(() => {
    void load()
    const refresh = () => { if (!document.hidden) void load() }
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    window.addEventListener('tpp:notifications-updated', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      request.current++
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('tpp:notifications-updated', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [load])

  async function markRead(id?: number) {
    try {
      await apiFetch(id ? `/api/notifications/${id}/read` : '/api/notifications/read-all', { method: 'PATCH' })
      await load()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update notifications')
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-slate-600">{unread} unread notification{unread === 1 ? '' : 's'}</p>
        </div>
        <button type="button" disabled={unread === 0} onClick={() => void markRead()} className="rounded-lg border border-blue-200 px-4 py-2 font-semibold text-blue-800 disabled:opacity-50">
          Mark all read
        </button>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {loading && <p>Loading notifications...</p>}
      {!error && !loading && items.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">You have no notifications.</p>}
      <div className="space-y-3">
        {items.map((item) => (
          <article key={item.id} className={`rounded-xl border p-4 ${item.isRead ? 'border-slate-200 bg-white' : 'border-blue-200 bg-blue-50'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                {item.linkedType && destinations[item.linkedType] && (
                  <Link className="text-sm font-semibold text-blue-700" reloadDocument={destinations[item.linkedType].endsWith('.html')} to={destinations[item.linkedType]}>View details</Link>
                )}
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
      {total > 20 && <nav aria-label="Notification pages" className="flex justify-between">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>{page} / {Math.ceil(total / 20)}</span>
        <button disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Next</button>
      </nav>}
    </section>
  )
}
