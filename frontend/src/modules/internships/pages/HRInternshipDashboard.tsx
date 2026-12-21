import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { closeInternship, getHRInternships, publishInternship } from '../internshipApi'
import type { Internship } from '../types'

export default function HRInternshipDashboard() {
  const [internships, setInternships] = useState<Internship[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadInternships() {
    try {
      setLoading(true)
      setError('')
      const data = await getHRInternships()
      setInternships(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load internships.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadInternships()
  }, [])

  async function handlePublish(id: number) {
    try {
      await publishInternship(id)
      await loadInternships()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish internship.')
    }
  }

  async function handleClose(id: number) {
    try {
      await closeInternship(id)
      await loadInternships()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to close internship.')
    }
  }

  const count = (status: string) =>
    internships.filter((item) => item.status === status).length

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Internship Management</h1>
          <p className="mt-1 text-sm text-gray-500">Create and manage your internship opportunities.</p>
        </div>
        <Link to="/internships/create"
          className="rounded-lg bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800">
          + Create Internship
        </Link>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="desk-metrics grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Draft', value: count('DRAFT') },
          { label: 'Published', value: count('OPEN') },
          { label: 'Closed', value: count('CLOSED') },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-2 text-3xl font-bold text-purple-700">{item.value}</p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="font-semibold text-gray-900">Your Internships</h2>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading internships...</p>
        ) : internships.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">No internships created yet.</p>
        ) : (
          <div className="divide-y">
            {internships.map((item) => (
              <div key={item.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{item.title}</h3>
                  <p className="mt-1 text-sm text-gray-600">{item.organization} · {item.location}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {item.domain} · {item.duration} · {item.work_mode}
                  </p>
                  <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                    item.status === 'OPEN' ? 'bg-green-100 text-green-700' :
                    item.status === 'CLOSED' ? 'bg-gray-100 text-gray-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>{item.status}</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link to={`/internships/${item.id}`}
                    className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50">View</Link>
                  {item.status === 'DRAFT' && (
                    <>
                      <Link to={`/internships/${item.id}/edit`}
                        className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50">Edit</Link>
                      <button onClick={() => void handlePublish(item.id)}
                        className="rounded-lg bg-purple-700 px-3 py-2 text-sm text-white hover:bg-purple-800">Publish</button>
                    </>
                  )}
                  {item.status === 'OPEN' && (
                    <>
                      <Link to={`/internships/${item.id}/applicants`}
                        className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50">Applicants</Link>
                      <button onClick={() => void handleClose(item.id)}
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50">Close</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
