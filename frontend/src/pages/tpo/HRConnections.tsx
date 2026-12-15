import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CompanyDetailsModal,
  ConfirmConnectionActionModal,
  ConnectionDetailsModal,
  ConnectionStatusBadge,
  type ConfirmActionType,
} from '../../components/connections/ConnectionModals'
import {
  acceptConnection,
  deactivateConnection,
  formatTimestamp,
  getConnectionDetail,
  getVerifiedCompany,
  listReceivedConnections,
  listVerifiedCompanies,
  rejectConnection,
  type ConnectionRecord,
  type ConnectionStatus,
  type OrganizationCompany,
} from '../../services/connectionsApi'

type TabKey = 'received' | 'connected' | 'companies'

const STATUS_OPTIONS: Array<{ value: '' | ConnectionStatus; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'INACTIVE', label: 'Inactive' },
]

export default function HRConnections() {
  const [activeTab, setActiveTab] = useState<TabKey>('received')

  const [received, setReceived] = useState<ConnectionRecord[]>([])
  const [companies, setCompanies] = useState<OrganizationCompany[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [requestSearch, setRequestSearch] = useState('')
  const [requestStatus, setRequestStatus] = useState<'' | ConnectionStatus>('')

  const [companySearch, setCompanySearch] = useState('')
  const [industryFilter, setIndustryFilter] = useState('')
  const [countryFilter, setCountryFilter] = useState('')

  const [selectedCompany, setSelectedCompany] = useState<OrganizationCompany | null>(null)
  const [selectedConnection, setSelectedConnection] = useState<ConnectionRecord | null>(null)
  const [confirmState, setConfirmState] = useState<{
    action: ConfirmActionType
    connection: ConnectionRecord
  } | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [receivedItems, companyItems] = await Promise.all([
        listReceivedConnections(),
        listVerifiedCompanies(),
      ])
      setReceived(receivedItems)
      setCompanies(companyItems)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Unable to load HR connection requests.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([listReceivedConnections(), listVerifiedCompanies()])
      .then(([receivedItems, companyItems]) => {
        if (!active) return
        setReceived(receivedItems)
        setCompanies(companyItems)
      })
      .catch((caught: unknown) => {
        if (!active) return
        setError(
          caught instanceof Error
            ? caught.message
            : 'Unable to load HR connection requests.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filteredReceived = useMemo(() => {
    const term = requestSearch.trim().toLowerCase()
    return received.filter((item) => {
      const matchesStatus = !requestStatus || item.status === requestStatus
      const matchesTerm =
        !term ||
        item.companyName.toLowerCase().includes(term) ||
        item.companyIndustry.toLowerCase().includes(term) ||
        item.companyHeadquarters.toLowerCase().includes(term)
      return matchesStatus && matchesTerm
    })
  }, [received, requestStatus, requestSearch])

  const connectedCompanies = useMemo(
    () => received.filter((item) => item.status === 'ACCEPTED'),
    [received],
  )

  const pendingCount = useMemo(
    () => received.filter((item) => item.status === 'PENDING').length,
    [received],
  )

  const industries = useMemo(
    () => [...new Set(companies.map((c) => c.industry).filter(Boolean))].sort(),
    [companies],
  )

  const countries = useMemo(
    () => [...new Set(companies.map((c) => c.country).filter(Boolean))].sort(),
    [companies],
  )

  const filteredCompanies = useMemo(() => {
    const term = companySearch.trim().toLowerCase()
    return companies.filter((company) => {
      const matchesTerm =
        !term ||
        company.companyName.toLowerCase().includes(term) ||
        company.industry.toLowerCase().includes(term) ||
        company.headquarters.toLowerCase().includes(term)
      const matchesIndustry = !industryFilter || company.industry === industryFilter
      const matchesCountry = !countryFilter || company.country === countryFilter
      return matchesTerm && matchesIndustry && matchesCountry
    })
  }, [companies, companySearch, industryFilter, countryFilter])

  const openCompanyDetails = async (companyId: number) => {
    setModalError('')
    try {
      setSelectedCompany(await getVerifiedCompany(companyId))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load company details.')
    }
  }

  const openConnectionDetails = async (connectionId: number) => {
    setModalError('')
    try {
      setSelectedConnection(await getConnectionDetail(connectionId))
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Unable to load connection details.',
      )
    }
  }

  const handleConfirmDecision = async (note: string) => {
    if (!confirmState || submitting) return
    setSubmitting(true)
    setModalError('')
    setSuccess('')
    try {
      const { action, connection } = confirmState
      if (action === 'accept') {
        await acceptConnection(connection.id, note)
        setSuccess(`Accepted connection request from ${connection.companyName}.`)
      } else if (action === 'reject') {
        await rejectConnection(connection.id, note)
        setSuccess(`Rejected connection request from ${connection.companyName}.`)
      } else if (action === 'deactivate') {
        await deactivateConnection(connection.id, note)
        setSuccess(`Marked connection with ${connection.companyName} as inactive.`)
      }
      setConfirmState(null)
      setSelectedConnection(null)
      await loadAll()
    } catch (caught) {
      setModalError(
        caught instanceof Error ? caught.message : 'Unable to complete action.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">HR Connections</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review incoming company connection requests, inspect verified company profiles, and manage connected employers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Refresh
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Pending Requests</p>
          <p className="mt-2 text-3xl font-bold text-amber-700">{pendingCount}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Connected Companies</p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{connectedCompanies.length}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Verified Companies</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{companies.length}</p>
        </article>
      </div>

      {success && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {success}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['received', `Received Requests (${received.length})`],
            ['connected', `Connected Companies (${connectedCompanies.length})`],
            ['companies', `Company Directory (${companies.length})`],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab
                ? 'bg-blue-950 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'received' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Received Connection Requests</h2>
              <p className="text-sm text-slate-500">
                Accept or reject pending requests sent by verified companies.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                placeholder="Search company or industry..."
                value={requestSearch}
                onChange={(event) => setRequestSearch(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={requestStatus}
                onChange={(event) => setRequestStatus(event.target.value as '' | ConnectionStatus)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.label} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Loading requests...</p>
          ) : filteredReceived.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No connection requests match your filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Industry</th>
                    <th className="px-4 py-3">Message</th>
                    <th className="px-4 py-3">Requested</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredReceived.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void openCompanyDetails(item.companyId)}
                          className="font-semibold text-blue-800 hover:underline text-left"
                        >
                          {item.companyName}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{item.companyIndustry}</td>
                      <td className="max-w-xs truncate px-4 py-3 text-slate-600">
                        {item.message || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {formatTimestamp(item.requestedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <ConnectionStatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void openConnectionDetails(item.id)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Details
                        </button>
                        {item.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => {
                                setModalError('')
                                setConfirmState({ action: 'accept', connection: item })
                              }}
                              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => {
                                setModalError('')
                                setConfirmState({ action: 'reject', connection: item })
                              }}
                              className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'connected' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Connected Companies</h2>
            <p className="text-sm text-slate-500">
              Companies whose connection requests have been accepted by your college.
            </p>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Loading connected companies...
            </p>
          ) : connectedCompanies.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No connected companies yet.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {connectedCompanies.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">{item.companyName}</h3>
                        <p className="text-sm text-slate-500">
                          {item.companyIndustry} · {item.companyHeadquarters}, {item.companyCountry}
                        </p>
                      </div>
                      <ConnectionStatusBadge status={item.status} />
                    </div>
                    <p className="mt-3 text-xs text-slate-600">
                      Recruitment Email: {item.companyRecruitmentEmail}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Accepted on {formatTimestamp(item.decidedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void openCompanyDetails(item.companyId)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Company Details
                    </button>
                    <button
                      type="button"
                      onClick={() => void openConnectionDetails(item.id)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Connection Details
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setModalError('')
                        setConfirmState({ action: 'deactivate', connection: item })
                      }}
                      className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
                    >
                      Mark Inactive
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'companies' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Verified Company Directory</h2>
              <p className="text-sm text-slate-500">
                Browse verified employers and their current connection status with your college.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                placeholder="Search company or HQ..."
                value={companySearch}
                onChange={(event) => setCompanySearch(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={industryFilter}
                onChange={(event) => setIndustryFilter(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">All Industries</option>
                {industries.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <select
                value={countryFilter}
                onChange={(event) => setCountryFilter(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">All Countries</option>
                {countries.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Loading companies...</p>
          ) : filteredCompanies.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No verified companies match your search.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredCompanies.map((company) => (
                <article
                  key={company.id}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-slate-900">{company.companyName}</h3>
                      <ConnectionStatusBadge status={company.connectionStatus} />
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{company.industry}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      {company.headquarters}, {company.country}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => void openCompanyDetails(company.id)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Details
                    </button>
                    {company.connectionId && (
                      <button
                        type="button"
                        onClick={() => void openConnectionDetails(company.connectionId!)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Connection
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {selectedCompany && (
        <CompanyDetailsModal
          company={selectedCompany}
          onClose={() => setSelectedCompany(null)}
        />
      )}

      {selectedConnection && (
        <ConnectionDetailsModal
          connection={selectedConnection}
          viewerRole="TPO"
          busy={submitting}
          onClose={() => setSelectedConnection(null)}
          onAccept={(conn) => {
            setModalError('')
            setConfirmState({ action: 'accept', connection: conn })
          }}
          onReject={(conn) => {
            setModalError('')
            setConfirmState({ action: 'reject', connection: conn })
          }}
          onDeactivate={(conn) => {
            setModalError('')
            setConfirmState({ action: 'deactivate', connection: conn })
          }}
        />
      )}

      {confirmState && (
        <ConfirmConnectionActionModal
          action={confirmState.action}
          targetName={confirmState.connection.companyName}
          submitting={submitting}
          error={modalError}
          onClose={() => setConfirmState(null)}
          onConfirm={(note) => void handleConfirmDecision(note)}
        />
      )}
    </section>
  )
}
