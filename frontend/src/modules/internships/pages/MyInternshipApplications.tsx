import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyInternshipApplications } from '../internshipApi'
import type { InternshipApplication } from '../types'

export default function MyInternshipApplications() {
  const [items, setItems] = useState<InternshipApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        setItems(await getMyInternshipApplications())
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load your applications.')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  const statusStyle = (status: string) => {
    if (status === 'SELECTED') return 'bg-green-100 text-green-700'
    if (status === 'REJECTED') return 'bg-red-100 text-red-700'
    if (status === 'SHORTLISTED') return 'bg-blue-100 text-blue-700'
    return 'bg-amber-100 text-amber-700'
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Internship Applications</h1>
          <p className="mt-1 text-sm text-gray-500">Track the status of your internship applications.</p>
        </div>
        <Link to="/student/internships" className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-800">Explore Internships</Link>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="text-sm text-gray-500">Loading applications...</p> :
        items.length === 0 ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-500">You have not applied to any internal internships yet.</div> :
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="divide-y">
            {items.map((application) => (
              <div key={application.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-gray-900">Internship #{application.internship_id}</h2>
                  <p className="mt-1 text-xs text-gray-500">Application ID: {application.id}</p>
                  <p className="mt-1 text-xs text-gray-500">Applied: {new Date(application.applied_at).toLocaleDateString()}</p>
                </div>
                <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(application.status)}`}>{application.status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      }
    </div>
  )
}
