import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../../services/api'
import type { ConnectionCompany, ConnectionRequest } from '../types'

function CompanyDirectory() {
  const [companies, setCompanies] = useState<ConnectionCompany[]>([])
  const [requests, setRequests] = useState<ConnectionRequest[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async (signal?: AbortSignal) => {
    try {
      const [companyData, requestData] = await Promise.all([
        apiFetch<ConnectionCompany[]>('/api/connections/companies', { signal }),
        apiFetch<ConnectionRequest[]>('/api/connections/sent', { signal }),
      ])
      if (signal?.aborted) return
      setCompanies(companyData)
      setRequests(requestData)
      setError('')
    } catch (loadError) {
      if (signal?.aborted) return
      setError(loadError instanceof Error ? loadError.message : 'Unable to load companies.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      apiFetch<ConnectionCompany[]>('/api/connections/companies', { signal: controller.signal }),
      apiFetch<ConnectionRequest[]>('/api/connections/sent', { signal: controller.signal }),
    ]).then(([companyData, requestData]) => {
      if (controller.signal.aborted) return
      setCompanies(companyData)
      setRequests(requestData)
      setError('')
      setLoading(false)
    }).catch((loadError: unknown) => {
      if (controller.signal.aborted) return
      setError(loadError instanceof Error ? loadError.message : 'Unable to load companies.')
      setLoading(false)
    })
    return () => controller.abort()
  }, [])

  const filteredCompanies = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return companies
    return companies.filter((company) =>
      [
        company.companyName,
        company.industry,
        company.headquarters,
        company.country,
      ].some((value) => value.toLowerCase().includes(term)),
    )
  }, [companies, search])

  const connectedCompanies = requests.filter((request) => request.status === 'ACCEPTED')

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-semibold tracking-wide text-blue-600">COLLEGE–HR CONNECTION</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Company Directory</h1>
          <p className="mt-2 text-slate-500">Browse verified companies and start a connection.</p>
        </div>
        <Link
          to="/tpo/hr-connections/sent"
          className="rounded-lg border border-blue-600 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50"
        >
          View sent requests
        </Link>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Connected companies</h2>
            <p className="mt-1 text-sm text-slate-500">Requests accepted by HR.</p>
          </div>
          <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">
            {connectedCompanies.length} connected
          </span>
        </div>
        {connectedCompanies.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-3">
            {connectedCompanies.map((request) => (
              <li key={request.id} className="rounded-lg border border-green-200 px-4 py-3">
                <p className="font-semibold text-slate-800">{request.company.companyName}</p>
                <p className="text-sm text-slate-500">{request.company.industry}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Accepted company connections will appear here.</p>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Explore companies</h2>
            <p className="mt-1 text-slate-500">Only verified company profiles are listed.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              void load()
            }}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-white disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
        <label className="mt-5 block">
          <span className="sr-only">Search companies</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search company, industry, or location"
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          />
        </label>

        {loading ? (
          <p className="mt-8 text-center text-slate-500">Loading verified companies…</p>
        ) : filteredCompanies.length === 0 ? (
          <p className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            No verified companies match your search.
          </p>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredCompanies.map((company) => (
              <article key={company.id} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold text-slate-900">{company.companyName}</h3>
                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    {company.status}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-blue-700">{company.industry}</p>
                <p className="mt-3 text-sm text-slate-600">{company.headquarters}, {company.country}</p>
                <Link
                  to={`/tpo/hr-connections/companies/${company.id}`}
                  className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                >
                  View details
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default CompanyDirectory
