import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  adminListProviders,
  PROVIDER_STATUS_META,
  PROVIDER_TYPES,
  type Provider,
  type ProviderStatus,
} from '../../services/providersApi'

export default function AdminProvidersQueue() {
  const [providers, setProviders] = useState<Provider[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ProviderStatus | ''>('')
  const [providerType, setProviderType] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const pageSize = 15

  useEffect(() => {
    let active = true
    adminListProviders({
      search: search.trim() || undefined,
      status: statusFilter,
      providerType: providerType || undefined,
      page,
      pageSize,
    })
      .then((result) => {
        if (!active) return
        setProviders(result.items)
        setTotal(result.total)
        setError('')
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load providers queue.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [search, statusFilter, providerType, page])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Admin Provider Verification Queue
            </h1>
            <p className="text-sm text-slate-600">
              Review opportunity provider and training partner registrations, verify documents, and manage status.
            </p>
          </div>
          <Link
            to="/admin"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Admin Dashboard
          </Link>
        </header>

        <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1)
              setSearch(e.target.value)
            }}
            placeholder="Search organization, email, city..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1)
              setStatusFilter(e.target.value as ProviderStatus | '')
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending Review</option>
            <option value="NEEDS_CORRECTION">Corrections Required</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DISABLED">Disabled</option>
          </select>
          <select
            value={providerType}
            onChange={(e) => {
              setPage(1)
              setProviderType(e.target.value)
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Provider Types</option>
            {PROVIDER_TYPES.map((typeOption) => (
              <option key={typeOption} value={typeOption}>
                {typeOption}
              </option>
            ))}
          </select>
        </section>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading providers...
            </div>
          ) : providers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No provider organizations match your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Categories</th>
                    <th className="px-4 py-3">Document</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {providers.map((provider) => (
                    <tr key={provider.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {provider.organizationName}
                        </p>
                        <p className="text-xs text-slate-500">{provider.email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{provider.providerType}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {provider.categories.slice(0, 3).map((cat) => (
                            <span
                              key={cat}
                              className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800"
                            >
                              {cat}
                            </span>
                          ))}
                          {provider.categories.length > 3 && (
                            <span className="text-xs text-slate-500">
                              +{provider.categories.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {provider.verificationDocumentFileName ? 'PDF Uploaded' : 'Missing'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${PROVIDER_STATUS_META[provider.status].badgeClass}`}
                        >
                          {PROVIDER_STATUS_META[provider.status].label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/admin/providers/${provider.id}`}
                          className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                        >
                          Review Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span>
                Showing page {page} of {totalPages} ({total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded border border-slate-300 px-2.5 py-1 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded border border-slate-300 px-2.5 py-1 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
  )
}
