import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getInternshipApplicants, updateInternshipApplicationStatus } from '../internshipApi'
import type { InternshipApplication, InternshipApplicationStatus } from '../types'

const statuses: InternshipApplicationStatus[] = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'SELECTED',
  'REJECTED',
]

export default function InternshipApplicants() {
  const { id } = useParams()
  const [items, setItems] = useState<InternshipApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState<number | null>(null)

  async function loadApplicants() {
    if (!id) {
      setError('Internship ID is missing.')
      setLoading(false)
      return
    }
    try {
      setError('')
      setItems(await getInternshipApplicants(Number(id)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load applicants.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadApplicants()
  }, [id])

  async function changeStatus(applicationId: number, status: InternshipApplicationStatus) {
    try {
      setSavingId(applicationId)
      setError('')
      await updateInternshipApplicationStatus(applicationId, status)
      await loadApplicants()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update application status.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Internship Applicants</h1>
          <p className="mt-1 text-sm text-gray-500">Review applicants and update their application status.</p>
        </div>
        <Link to="/internships/hr" className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50">Back to Dashboard</Link>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="text-sm text-gray-500">Loading applicants...</p> :
        items.length === 0 ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-500">No applicants found for this internship.</div> :
        <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4">Application ID</th>
                <th className="px-5 py-4">Student ID</th>
                <th className="px-5 py-4">Applied Date</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((application) => (
                <tr key={application.id}>
                  <td className="px-5 py-4 font-medium">#{application.id}</td>
                  <td className="px-5 py-4">{application.student_id}</td>
                  <td className="px-5 py-4">{new Date(application.applied_at).toLocaleDateString()}</td>
                  <td className="px-5 py-4">{application.status.replace('_', ' ')}</td>
                  <td className="px-5 py-4">
                    <select value={application.status}
                      disabled={savingId === application.id}
                      onChange={(e) => void changeStatus(application.id, e.target.value as InternshipApplicationStatus)}
                      className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">
                      {statuses.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    </div>
  )
}
