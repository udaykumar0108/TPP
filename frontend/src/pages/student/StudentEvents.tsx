import { useEffect, useState } from 'react'
import { apiFetch } from '../../services/api'

type PlacementEvent = {
  id: number
  title: string
  description: string
  date: string
  time: string
  venue: string
  type: string
}

function fetchUpcomingEvents() {
  return apiFetch<PlacementEvent[]>('/api/events?upcoming_only=true')
}

export default function StudentEvents() {
  const [events, setEvents] = useState<PlacementEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadEvents() {
    setLoading(true)
    setError('')
    try {
      setEvents(await fetchUpcomingEvents())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load events.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchUpcomingEvents()
      .then((upcomingEvents) => {
        if (active) setEvents(upcomingEvents)
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load events.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">College events & workshops</h1>
        <p className="mt-1 text-slate-600">Published upcoming events for your college and shared placement activities.</p>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {error && !loading && (
        <button type="button" onClick={() => void loadEvents()} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700">
          Retry loading events
        </button>
      )}
      {loading && <p className="rounded-lg bg-white p-5 text-slate-600">Loading events...</p>}
      {!loading && !error && events.length === 0 && (
        <p className="rounded-lg bg-white p-5 text-slate-600">There are no published upcoming events for your college right now.</p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {events.map((event) => (
          <article key={event.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-900">{event.title}</h2>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800">{event.type}</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">{event.description}</p>
            <p className="mt-4 text-sm font-medium text-slate-700">
              {new Date(`${event.date}T00:00:00`).toLocaleDateString()} at {event.time.slice(0, 5)}
            </p>
            <p className="mt-1 text-sm text-slate-500">{event.venue}</p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await apiFetch(`/api/events/${event.id}/register`, { method: 'POST' })
                  await loadEvents()
                } catch (caught) {
                  setError(caught instanceof Error ? caught.message : 'Unable to register')
                }
              }}
              className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Register
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
