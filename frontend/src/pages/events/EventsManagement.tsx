
import { useEffect, useState } from 'react'
import { apiFetch } from '../../services/api'

type Event = {
  id: number
  title: string
  description: string
  date: string
  time: string
  venue: string
  type: string
  status: string
}

// Manages event creation, editing, deletion, and the event summary/list UI.
function EventsManagement() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingEventId, setEditingEventId] = useState<number | null>(null)
  const [form, setForm] = useState({
  title: '',
  description: '',
  date: '',
  time: '',
  venue: '',
  type: 'Workshop',
  status: 'Draft',
})

async function loadEvents() {
  setLoading(true)
  setError('')
  try { setEvents(await apiFetch<Event[]>('/api/events')) }
  catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to load events') }
  finally { setLoading(false) }
}

useEffect(() => {
  apiFetch<Event[]>('/api/events')
    .then(setEvents)
    .catch((caught) => setError(caught instanceof Error ? caught.message : 'Unable to load events'))
    .finally(() => setLoading(false))
}, [])

// Updates the matching form field as the user edits event details.
const handleChange = (
  event: React.ChangeEvent<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >
) => {
  const { name, value } = event.target

  setForm((previousForm) => ({
    ...previousForm,
    [name]: value,
  }))
}

// Creates a new event or saves edits, then resets and closes the form.
const handleAddEvent = async (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault()
  setError('')
  try {
    if (editingEventId !== null) {
      await apiFetch<Event>(`/api/events/${editingEventId}`, { method: 'PUT', body: JSON.stringify(form) })
    } else {
      await apiFetch<Event>('/api/events', { method: 'POST', body: JSON.stringify(form) })
    }
    await loadEvents()
  } catch (caught) {
    setError(caught instanceof Error ? caught.message : 'Unable to save event')
    return
  }

  setForm({
    title: '',
    description: '',
    date: '',
    time: '',
    venue: '',
    type: 'Workshop',
    status: 'Draft',
  })

  setEditingEventId(null)
  setShowForm(false)
}

// Removes the event with the supplied ID from the event list.
const handleDeleteEvent = async (id: number) => {
  setError('')
  try {
    await apiFetch(`/api/events/${id}`, { method: 'DELETE' })
    await loadEvents()
  } catch (caught) {
    setError(caught instanceof Error ? caught.message : 'Unable to delete event')
  }
}

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Events & Workshops
          </h2>
          <p className="text-slate-500 mt-1">
            Create and manage placement events and workshops.
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700"
        >
          {showForm ? 'Close Form' : '+ Add New Event'}
        </button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {loading && <p className="text-slate-500">Loading events...</p>}

{showForm && (
  <div className="bg-white border border-slate-200 rounded-xl p-6">
    <h3 className="text-lg font-semibold text-slate-800 mb-4">
      {editingEventId !== null ? 'Edit Event' : 'Create New Event'}
    </h3>

    <form onSubmit={handleAddEvent} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">
          Event Title
        </label>
        <input
          type="text"
          name="title"
          value={form.title}
          onChange={handleChange}
          required
          className="w-full border border-slate-300 rounded-lg p-2.5"
          placeholder="Enter event title"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          Description
        </label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          required
          rows={3}
          className="w-full border border-slate-300 rounded-lg p-2.5"
          placeholder="Describe the event"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Date
          </label>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
            className="w-full border border-slate-300 rounded-lg p-2.5"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Time
          </label>
          <input
            type="time"
            name="time"
            value={form.time}
            onChange={handleChange}
            required
            className="w-full border border-slate-300 rounded-lg p-2.5"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Venue
          </label>
          <input
            type="text"
            name="venue"
            value={form.venue}
            onChange={handleChange}
            required
            className="w-full border border-slate-300 rounded-lg p-2.5"
            placeholder="Enter venue"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Event Type
          </label>
          <select
            name="type"
            value={form.type}
            onChange={handleChange}
            className="w-full border border-slate-300 rounded-lg p-2.5"
          >
            <option value="Workshop">Workshop</option>
            <option value="Placement Drive">Placement Drive</option>
            <option value="Seminar">Seminar</option>
            <option value="Webinar">Webinar</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Status
          </label>
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            className="w-full border border-slate-300 rounded-lg p-2.5"
          >
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        className="bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700"
      >
        {editingEventId !== null ? 'Update Event' : 'Create Event'}
      </button>
    </form>
  </div>
)}


      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm text-slate-500">Total Events</p>
          <h3 className="text-2xl font-bold mt-2">{events.length}</h3>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm text-slate-500">Published</p>
          <h3 className="text-2xl font-bold mt-2">
            {events.filter((event) => event.status === 'Published').length}
          </h3>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm text-slate-500">Drafts</p>
          <h3 className="text-2xl font-bold mt-2">
            {events.filter((event) => event.status === 'Draft').length}
          </h3>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">
          All Events
        </h3>

        {events.length === 0 ? (
          <p className="text-slate-500">No events have been added yet.</p>
        ) : (
          <div className="space-y-4">
            {events.map((event) => (
              <div
                key={event.id}
                className="border border-slate-200 rounded-lg p-4"
              >
                <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-slate-800">
                      {event.title}
                    </h4>
                    <p className="text-sm text-slate-500 mt-1">
                      {event.description}
                    </p>
                    <p className="text-sm text-slate-600 mt-2">
                      {event.date} at {event.time} · {event.venue}
                    </p>
                    <p className="text-sm text-slate-500 mt-1">
                      Type: {event.type}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
  <span className="text-sm font-medium text-blue-700 bg-blue-50 px-3 py-1 rounded-full h-fit">
    {event.status}
  </span>

  <button
    onClick={() => {
  setEditingEventId(event.id)

  setForm({
    title: event.title,
    description: event.description,
    date: event.date,
    time: event.time,
    venue: event.venue,
    type: event.type,
    status: event.status,
  })

  setShowForm(true)
}}
    className="text-sm bg-amber-100 text-amber-700 px-3 py-1 rounded-lg hover:bg-amber-200"
  >
    Edit
  </button>
  <button
    onClick={() => {
      const confirmed = window.confirm(
        'Are you sure you want to delete this event?'
      )

      if (confirmed) {
        handleDeleteEvent(event.id)

        if (editingEventId === event.id) {
          setEditingEventId(null)
          setShowForm(false)
        }
      }
    }}
    className="text-sm bg-red-100 text-red-700 px-3 py-1 rounded-lg hover:bg-red-200"
  >
    Delete
  </button>
</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default EventsManagement
