import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../../services/api'
import type { ConnectionCollege } from '../types'

function CollegeDirectory() {
  const [colleges, setColleges] = useState<ConnectionCollege[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async (signal?: AbortSignal) => {
    try {
      const data = await apiFetch<ConnectionCollege[]>('/api/connections/colleges', { signal })
      if (signal?.aborted) return
      setColleges(data)
      setError('')
    } catch (loadError) {
      if (signal?.aborted) return
      setError(loadError instanceof Error ? loadError.message : 'Unable to load colleges.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    apiFetch<ConnectionCollege[]>('/api/connections/colleges', { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setColleges(data)
        setError('')
        setLoading(false)
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return
        setError(loadError instanceof Error ? loadError.message : 'Unable to load colleges.')
        setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const filteredColleges = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return colleges
    return colleges.filter((college) =>
      [
        college.collegeName,
        college.university ?? '',
        college.city ?? '',
        college.state ?? '',
        college.departments ?? '',
      ].some((value) => value.toLowerCase().includes(term)),
    )
  }, [colleges, search])

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-semibold tracking-wide text-blue-600">COLLEGE–HR CONNECTION</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">College Directory</h1>
          <p className="mt-2 text-slate-500">Browse verified colleges and review your connection requests.</p>
        </div>
        <Link
          to="/hr/connections/received"
          className="rounded-lg border border-blue-600 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50"
        >
          Received requests
        </Link>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="block min-w-64 flex-1">
          <span className="sr-only">Search colleges</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search college, university, department, or location"
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setLoading(true)
            void load()
          }}
          disabled={loading}
          className="rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-white disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="py-10 text-center text-slate-500">Loading verified colleges…</p>
      ) : filteredColleges.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
          No verified colleges match your search.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredColleges.map((college) => (
            <article key={college.id} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">{college.collegeName}</h2>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  {college.organizationVerificationStatus}
                </span>
              </div>
              {college.university && <p className="mt-2 text-sm text-slate-600">{college.university}</p>}
              <p className="mt-3 text-sm text-slate-500">
                {[college.city, college.state].filter(Boolean).join(', ') || 'Location not provided'}
              </p>
              {college.departments && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{college.departments}</p>}
              <Link
                to={`/hr/connections/colleges/${college.id}`}
                className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
              >
                View details
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default CollegeDirectory
