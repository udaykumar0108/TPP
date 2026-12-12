import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiFetch } from '../../../services/api'
import type { ConnectionCompany } from '../types'

function CompanyDetails() {
  const { companyId } = useParams()
  const [company, setCompany] = useState<ConnectionCompany | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const id = Number(companyId)
    if (!Number.isSafeInteger(id) || id < 1) return () => controller.abort()

    apiFetch<ConnectionCompany>(`/api/connections/companies/${id}`, { signal: controller.signal })
      .then(setCompany)
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load company details.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [companyId])

  const validCompanyId = Number.isSafeInteger(Number(companyId)) && Number(companyId) > 0

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/tpo/hr-connections" className="font-semibold text-blue-700 hover:text-blue-900">
        ← Back to companies
      </Link>
      {!validCompanyId && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">Invalid company identifier.</p>}
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {validCompanyId && loading ? (
        <p className="py-10 text-center text-slate-500">Loading company details…</p>
      ) : validCompanyId && company ? (
        <article className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-semibold tracking-wide text-blue-600">VERIFIED COMPANY</p>
              <h1 className="mt-2 text-3xl font-bold text-slate-900">{company.companyName}</h1>
              <p className="mt-2 text-lg text-blue-700">{company.industry}</p>
            </div>
            <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
              {company.status}
            </span>
          </div>
          <dl className="mt-8 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div><dt className="text-sm text-slate-500">Headquarters</dt><dd className="mt-1 font-medium text-slate-800">{company.headquarters}, {company.country}</dd></div>
            <div><dt className="text-sm text-slate-500">Company size</dt><dd className="mt-1 font-medium text-slate-800">{company.companySize || 'Not provided'}</dd></div>
            <div><dt className="text-sm text-slate-500">Website</dt><dd className="mt-1"><a href={company.website} target="_blank" rel="noreferrer" className="break-all font-medium text-blue-700 hover:underline">{company.website}</a></dd></div>
            <div><dt className="text-sm text-slate-500">Recruitment contact</dt><dd className="mt-1"><a href={`mailto:${company.recruitmentEmail}`} className="break-all font-medium text-blue-700 hover:underline">{company.recruitmentEmail}</a></dd></div>
          </dl>
          <Link
            to={`/tpo/hr-connections/companies/${company.id}/request`}
            className="mt-8 inline-flex rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Send connection request
          </Link>
        </article>
      ) : null}
    </div>
  )
}

export default CompanyDetails
