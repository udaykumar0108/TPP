import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiFetch } from '../../../services/api'
import type { ConnectionCollege } from '../types'

function CollegeDetails() {
  const { collegeId } = useParams()
  const [college, setCollege] = useState<ConnectionCollege | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const id = Number(collegeId)
    if (!Number.isSafeInteger(id) || id < 1) return () => controller.abort()

    apiFetch<ConnectionCollege>(`/api/connections/colleges/${id}`, { signal: controller.signal })
      .then(setCollege)
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load college details.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [collegeId])

  const validCollegeId = Number.isSafeInteger(Number(collegeId)) && Number(collegeId) > 0

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/hr/connections" className="font-semibold text-blue-700 hover:text-blue-900">
        ← Back to colleges
      </Link>
      {!validCollegeId && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">Invalid college identifier.</p>}
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {validCollegeId && loading ? (
        <p className="py-10 text-center text-slate-500">Loading college details…</p>
      ) : validCollegeId && college ? (
        <article className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-semibold tracking-wide text-blue-600">VERIFIED COLLEGE</p>
              <h1 className="mt-2 text-3xl font-bold text-slate-900">{college.collegeName}</h1>
              {college.university && <p className="mt-2 text-lg text-slate-600">{college.university}</p>}
            </div>
            <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
              {college.organizationVerificationStatus}
            </span>
          </div>
          <dl className="mt-8 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div><dt className="text-sm text-slate-500">Location</dt><dd className="mt-1 font-medium text-slate-800">{[college.address, college.city, college.state].filter(Boolean).join(', ') || 'Not provided'}</dd></div>
            <div><dt className="text-sm text-slate-500">College type</dt><dd className="mt-1 font-medium text-slate-800">{college.collegeType || 'Not provided'}</dd></div>
            <div><dt className="text-sm text-slate-500">Departments</dt><dd className="mt-1 font-medium text-slate-800">{college.departments || 'Not provided'}</dd></div>
            <div><dt className="text-sm text-slate-500">Graduation years</dt><dd className="mt-1 font-medium text-slate-800">{college.graduationYears || 'Not provided'}</dd></div>
            <div><dt className="text-sm text-slate-500">Placement contact</dt><dd className="mt-1 font-medium text-slate-800">{college.placementContact || 'Not provided'}</dd></div>
            <div><dt className="text-sm text-slate-500">Placement email</dt><dd className="mt-1">{college.placementEmail ? <a href={`mailto:${college.placementEmail}`} className="break-all font-medium text-blue-700 hover:underline">{college.placementEmail}</a> : <span className="font-medium text-slate-800">Not provided</span>}</dd></div>
            {college.placementPhone && <div><dt className="text-sm text-slate-500">Placement phone</dt><dd className="mt-1 font-medium text-slate-800">{college.placementPhone}</dd></div>}
            {college.website && <div><dt className="text-sm text-slate-500">Website</dt><dd className="mt-1"><a href={college.website} target="_blank" rel="noreferrer" className="break-all font-medium text-blue-700 hover:underline">{college.website}</a></dd></div>}
          </dl>
          <Link
            to="/hr/connections/received"
            className="mt-8 inline-flex rounded-lg border border-blue-600 px-5 py-3 font-semibold text-blue-700 hover:bg-blue-50"
          >
            Review received requests
          </Link>
        </article>
      ) : null}
    </div>
  )
}

export default CollegeDetails
