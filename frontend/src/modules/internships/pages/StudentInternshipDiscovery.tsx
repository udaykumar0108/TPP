import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getStudentInternships } from '../internshipApi'
import type { Internship, InternshipFilters } from '../types'

export default function StudentInternshipDiscovery() {
  const [items, setItems] = useState<Internship[]>([])
  const [filters, setFilters] = useState<InternshipFilters>({
    q: '',
    domain: '',
    work_mode: '',
    location: '',
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadInternships(searchFilters = filters) {
    try {
      setLoading(true)
      setError('')
      const data = await getStudentInternships(searchFilters)
      setItems(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load internships.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadInternships()
  }, [])

  function updateFilter(field: keyof InternshipFilters, value: string) {
    setFilters((previous) => ({ ...previous, [field]: value }))
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void loadInternships(filters)
  }

  function clearFilters() {
    const empty: InternshipFilters = { q: '', domain: '', work_mode: '', location: '' }
    setFilters(empty)
    void loadInternships(empty)
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Explore Internships</h1>
        <p className="mt-1 text-sm text-gray-500">Find internship opportunities that match your interests.</p>
      </div>

      <form onSubmit={handleSearch} className="grid gap-3 rounded-xl border bg-white p-5 shadow-sm md:grid-cols-2 lg:grid-cols-4">
        <input value={filters.q ?? ''} onChange={(e) => updateFilter('q', e.target.value)}
          placeholder="Search title or keyword" className="rounded-lg border px-3 py-2 text-sm" />
        <input value={filters.domain ?? ''} onChange={(e) => updateFilter('domain', e.target.value)}
          placeholder="Domain" className="rounded-lg border px-3 py-2 text-sm" />
        <select value={filters.work_mode ?? ''} onChange={(e) => updateFilter('work_mode', e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm">
          <option value="">All work modes</option>
          <option value="ONSITE">Onsite</option>
          <option value="REMOTE">Remote</option>
          <option value="HYBRID">Hybrid</option>
        </select>
        <input value={filters.location ?? ''} onChange={(e) => updateFilter('location', e.target.value)}
          placeholder="Location" className="rounded-lg border px-3 py-2 text-sm" />
        <div className="flex flex-wrap gap-2 md:col-span-2 lg:col-span-4">
          <button type="submit" className="rounded-lg bg-purple-700 px-5 py-2 text-sm font-semibold text-white hover:bg-purple-800">Search</button>
          <button type="button" onClick={clearFilters} className="rounded-lg border px-5 py-2 text-sm hover:bg-gray-50">Clear Filters</button>
        </div>
      </form>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">Available Opportunities</h2>
        <span className="text-sm text-gray-500">{items.length} found</span>
      </div>

      {loading ? <p className="text-sm text-gray-500">Loading internships...</p> :
        items.length === 0 ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-500">No internships found. Try changing your filters.</div> :
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <article key={item.id} className="rounded-xl border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold text-gray-900">{item.title}</h3>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">OPEN</span>
              </div>
              <p className="mt-1 text-sm font-medium text-purple-700">{item.organization}</p>
              <p className="mt-3 line-clamp-3 text-sm text-gray-600">{item.description}</p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-gray-500">
                <span className="rounded bg-gray-100 px-2 py-1">{item.domain}</span>
                <span className="rounded bg-gray-100 px-2 py-1">{item.work_mode}</span>
                <span className="rounded bg-gray-100 px-2 py-1">{item.location}</span>
                <span className="rounded bg-gray-100 px-2 py-1">{item.duration}</span>
              </div>
              <p className="mt-3 text-xs text-gray-500">Deadline: {item.application_deadline}</p>
              <Link to={`/student/internships/${item.id}`} className="mt-5 inline-block rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-800">View Details</Link>
            </article>
          ))}
        </div>
      }
    </div>
  )
}
