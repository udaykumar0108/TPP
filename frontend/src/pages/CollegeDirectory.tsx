import { useCallback, useEffect, useMemo, useState } from 'react'
import { getAuthSession } from '../api/client'
import {
  CollegeDetailsModal,
  ConfirmConnectionActionModal,
  ConnectionDetailsModal,
  ConnectionStatusBadge,
  SendConnectionModal,
  type ConfirmActionType,
} from '../components/connections/ConnectionModals'
import {
  cancelConnection,
  createConnectionRequest,
  deactivateConnection,
  formatTimestamp,
  getConnectionDetail,
  getVerifiedCollege,
  listSentConnections,
  listVerifiedColleges,
  splitCsvValues,
  type ConnectionRecord,
  type ConnectionStatus,
  type OrganizationCollege,
} from '../services/connectionsApi'
import HRSidebar from './HRSidebar'
import './CollegeDirectory.css'

type TabKey = 'directory' | 'sent' | 'connected'

const STATUS_OPTIONS: Array<{ value: '' | ConnectionStatus; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'INACTIVE', label: 'Inactive' },
]

function CollegeDirectory() {
  const session = getAuthSession()
  const [activeTab, setActiveTab] = useState<TabKey>('directory')

  const [colleges, setColleges] = useState<OrganizationCollege[]>([])
  const [sentConnections, setSentConnections] = useState<ConnectionRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')

  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('')
  const [type, setType] = useState('')
  const [department, setDepartment] = useState('')
  const [graduationYear, setGraduationYear] = useState('')

  const [sentSearch, setSentSearch] = useState('')
  const [sentStatus, setSentStatus] = useState<'' | ConnectionStatus>('')

  const [selectedCollege, setSelectedCollege] = useState<OrganizationCollege | null>(null)
  const [requestTarget, setRequestTarget] = useState<OrganizationCollege | null>(null)
  const [selectedConnection, setSelectedConnection] = useState<ConnectionRecord | null>(null)
  const [confirmState, setConfirmState] = useState<{
    action: ConfirmActionType
    connection: ConnectionRecord
  } | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [collegeItems, sentItems] = await Promise.all([
        listVerifiedColleges(),
        listSentConnections(),
      ])
      setColleges(collegeItems)
      setSentConnections(sentItems)
    } catch (caught) {
      setLoadError(
        caught instanceof Error
          ? caught.message
          : 'Unable to load college directory and connections.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([listVerifiedColleges(), listSentConnections()])
      .then(([collegeItems, sentItems]) => {
        if (!active) return
        setColleges(collegeItems)
        setSentConnections(sentItems)
      })
      .catch((caught: unknown) => {
        if (!active) return
        setLoadError(
          caught instanceof Error
            ? caught.message
            : 'Unable to load college directory and connections.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const locations = useMemo(
    () =>
      [
        ...new Set(
          colleges
            .map((college) => [college.city, college.state].filter(Boolean).join(', '))
            .filter(Boolean),
        ),
      ].sort(),
    [colleges],
  )

  const types = useMemo(
    () =>
      [...new Set(colleges.map((college) => college.collegeType).filter(Boolean) as string[])].sort(),
    [colleges],
  )

  const departments = useMemo(
    () =>
      [...new Set(colleges.flatMap((college) => splitCsvValues(college.departments)))].sort(),
    [colleges],
  )

  const years = useMemo(
    () =>
      [...new Set(colleges.flatMap((college) => splitCsvValues(college.graduationYears)))].sort(),
    [colleges],
  )

  const filteredColleges = useMemo(() => {
    const term = search.trim().toLowerCase()
    return colleges.filter((college) => {
      const loc = [college.city, college.state].filter(Boolean).join(', ')
      const collegeDepts = splitCsvValues(college.departments)
      const collegeYears = splitCsvValues(college.graduationYears)
      const matchesSearch =
        !term ||
        college.collegeName.toLowerCase().includes(term) ||
        (college.university || '').toLowerCase().includes(term) ||
        loc.toLowerCase().includes(term)
      const matchesLocation = !location || loc === location
      const matchesType = !type || college.collegeType === type
      const matchesDept = !department || collegeDepts.includes(department)
      const matchesYear = !graduationYear || collegeYears.includes(graduationYear)
      return matchesSearch && matchesLocation && matchesType && matchesDept && matchesYear
    })
  }, [colleges, search, location, type, department, graduationYear])

  const filteredSent = useMemo(() => {
    const term = sentSearch.trim().toLowerCase()
    return sentConnections.filter((item) => {
      const matchesStatus = !sentStatus || item.status === sentStatus
      const matchesTerm =
        !term ||
        item.collegeName.toLowerCase().includes(term) ||
        (item.collegeCity || '').toLowerCase().includes(term) ||
        (item.collegeState || '').toLowerCase().includes(term)
      return matchesStatus && matchesTerm
    })
  }, [sentConnections, sentStatus, sentSearch])

  const connectedColleges = useMemo(
    () => sentConnections.filter((item) => item.status === 'ACCEPTED'),
    [sentConnections],
  )

  const pendingCount = useMemo(
    () => sentConnections.filter((item) => item.status === 'PENDING').length,
    [sentConnections],
  )

  const openCollegeDetails = async (collegeId: number) => {
    setModalError('')
    try {
      const detail = await getVerifiedCollege(collegeId)
      setSelectedCollege(detail)
    } catch (caught) {
      setLoadError(
        caught instanceof Error ? caught.message : 'Unable to load college details.',
      )
    }
  }

  const openConnectionDetails = async (connectionId: number) => {
    setModalError('')
    try {
      const detail = await getConnectionDetail(connectionId)
      setSelectedConnection(detail)
    } catch (caught) {
      setLoadError(
        caught instanceof Error ? caught.message : 'Unable to load connection details.',
      )
    }
  }

  const handleSendRequest = async (message: string) => {
    if (!requestTarget || submitting) return
    setSubmitting(true)
    setModalError('')
    setActionSuccess('')
    try {
      await createConnectionRequest(requestTarget.id, message)
      const targetName = requestTarget.collegeName
      setRequestTarget(null)
      setSelectedCollege(null)
      setActionSuccess(`Connection request sent to ${targetName}.`)
      await loadAll()
    } catch (caught) {
      setModalError(
        caught instanceof Error ? caught.message : 'Unable to send connection request.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmAction = async (note: string) => {
    if (!confirmState || submitting) return
    setSubmitting(true)
    setModalError('')
    setActionSuccess('')
    try {
      const { action, connection } = confirmState
      if (action === 'cancel') {
        await cancelConnection(connection.id)
        setActionSuccess(`Cancelled pending request to ${connection.collegeName}.`)
      } else if (action === 'deactivate') {
        await deactivateConnection(connection.id, note)
        setActionSuccess(`Marked connection with ${connection.collegeName} as inactive.`)
      }
      setConfirmState(null)
      setSelectedConnection(null)
      await loadAll()
    } catch (caught) {
      setModalError(
        caught instanceof Error ? caught.message : 'Unable to update connection.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setLocation('')
    setType('')
    setDepartment('')
    setGraduationYear('')
  }

  return (
    <div className="college-directory-page">
      <HRSidebar activePage="colleges" className="college-sidebar" />

      <main className="college-main space-y-6">
        <header className="college-header">
          <div>
            <h1>College Directory &amp; Connections</h1>
            <p>
              Search verified colleges, send connection requests, and track partnership status.
            </p>
          </div>
          <div className="college-user">
            <strong>{session?.full_name || 'HR Account'}</strong>
            <span>{session?.role || 'HR'}</span>
          </div>
        </header>

        <section className="college-summary">
          <div>
            <span>Verified Colleges</span>
            <h2>{colleges.length}</h2>
          </div>
          <div>
            <span>Pending Requests</span>
            <h2>{pendingCount}</h2>
          </div>
          <div>
            <span>Connected Colleges</span>
            <h2>{connectedColleges.length}</h2>
          </div>
        </section>

        {actionSuccess && (
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          >
            {actionSuccess}
          </p>
        )}

        {loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
            >
              Retry
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {(
            [
              ['directory', `College Directory (${colleges.length})`],
              ['sent', `Sent Requests (${sentConnections.length})`],
              ['connected', `Connected Colleges (${connectedColleges.length})`],
            ] as const
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === tab
                  ? 'bg-blue-950 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'directory' && (
          <>
            <section className="college-filter-card">
              <div className="college-section-heading">
                <div>
                  <h2>Find Verified Colleges</h2>
                  <p>Only administrator-verified institutions appear here.</p>
                </div>
                <button type="button" className="college-clear-button" onClick={clearFilters}>
                  Clear Filters
                </button>
              </div>

              <div className="college-filter-grid">
                <input
                  type="search"
                  placeholder="Search college, university, or city..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />

                <select value={location} onChange={(event) => setLocation(event.target.value)}>
                  <option value="">All Locations</option>
                  {locations.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <select value={type} onChange={(event) => setType(event.target.value)}>
                  <option value="">All College Types</option>
                  {types.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <select value={department} onChange={(event) => setDepartment(event.target.value)}>
                  <option value="">All Departments</option>
                  {departments.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <select
                  value={graduationYear}
                  onChange={(event) => setGraduationYear(event.target.value)}
                >
                  <option value="">All Graduation Years</option>
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <section className="college-list-section">
              <div className="college-section-heading">
                <div>
                  <h2>Verified Colleges</h2>
                  <p>{filteredColleges.length} college(s) found</p>
                </div>
              </div>

              {loading ? (
                <div className="college-empty">Loading verified colleges...</div>
              ) : filteredColleges.length === 0 ? (
                <div className="college-empty">
                  No verified colleges match your search or filters.
                </div>
              ) : (
                <div className="college-grid">
                  {filteredColleges.map((college) => {
                    const blocked =
                      college.connectionStatus === 'PENDING' ||
                      college.connectionStatus === 'ACCEPTED'
                    const depts = splitCsvValues(college.departments)
                    const gradYears = splitCsvValues(college.graduationYears)
                    const loc = [college.city, college.state].filter(Boolean).join(', ')

                    return (
                      <article className="college-card" key={college.id}>
                        <div className="college-card-top">
                          <div className="college-avatar">{college.collegeName.charAt(0)}</div>
                          <ConnectionStatusBadge status={college.connectionStatus} />
                        </div>

                        <h3>{college.collegeName}</h3>
                        <p className="college-location">
                          {loc || 'Location not specified'}
                          {college.collegeType ? ` · ${college.collegeType}` : ''}
                        </p>

                        {depts.length > 0 && (
                          <div className="college-tags">
                            {depts.slice(0, 6).map((item) => (
                              <span key={item}>{item}</span>
                            ))}
                          </div>
                        )}

                        {gradYears.length > 0 && (
                          <p className="college-years">Graduation: {gradYears.join(', ')}</p>
                        )}

                        <div className="college-card-actions">
                          <button
                            type="button"
                            className="college-view-button"
                            onClick={() => void openCollegeDetails(college.id)}
                          >
                            View Details
                          </button>
                          <button
                            type="button"
                            className="college-connect-button"
                            disabled={blocked || submitting}
                            onClick={() => {
                              setModalError('')
                              setRequestTarget(college)
                            }}
                          >
                            {college.connectionStatus === 'ACCEPTED'
                              ? 'Connected'
                              : college.connectionStatus === 'PENDING'
                                ? 'Pending'
                                : 'Connect'}
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'sent' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Sent Connection Requests</h2>
                <p className="text-sm text-slate-500">
                  Track status across Pending, Accepted, Rejected, Cancelled, and Inactive requests.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  placeholder="Filter by college..."
                  value={sentSearch}
                  onChange={(event) => setSentSearch(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={sentStatus}
                  onChange={(event) => setSentStatus(event.target.value as '' | ConnectionStatus)}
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
              <p className="py-8 text-center text-sm text-slate-500">Loading sent requests...</p>
            ) : filteredSent.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No sent connection requests match the current filter.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">College</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Message</th>
                      <th className="px-4 py-3">Requested</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredSent.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {item.collegeName}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {[item.collegeCity, item.collegeState].filter(Boolean).join(', ') || '—'}
                        </td>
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
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => {
                                setModalError('')
                                setConfirmState({ action: 'cancel', connection: item })
                              }}
                              className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                            >
                              Cancel
                            </button>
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
              <h2 className="text-lg font-bold text-slate-900">Connected Colleges</h2>
              <p className="text-sm text-slate-500">
                Colleges that have accepted your connection requests.
              </p>
            </div>

            {loading ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Loading connected colleges...
              </p>
            ) : connectedColleges.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No connected colleges yet. Send a connection request from the College Directory.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {connectedColleges.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-slate-900">{item.collegeName}</h3>
                          <p className="text-sm text-slate-500">
                            {[item.collegeCity, item.collegeState].filter(Boolean).join(', ') ||
                              'Location not specified'}
                          </p>
                        </div>
                        <ConnectionStatusBadge status={item.status} />
                      </div>
                      <p className="mt-3 text-xs text-slate-600">
                        Placement Contact: {item.collegePlacementContact || '—'} ·{' '}
                        {item.collegePlacementEmail || '—'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Accepted on {formatTimestamp(item.decidedAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void openCollegeDetails(item.collegeId)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        College Details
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

        {selectedCollege && (
          <CollegeDetailsModal
            college={selectedCollege}
            busy={submitting}
            onClose={() => setSelectedCollege(null)}
            onSendRequest={(college) => {
              setModalError('')
              setRequestTarget(college)
            }}
          />
        )}

        {requestTarget && (
          <SendConnectionModal
            college={requestTarget}
            submitting={submitting}
            error={modalError}
            onClose={() => setRequestTarget(null)}
            onSubmit={(msg) => void handleSendRequest(msg)}
          />
        )}

        {selectedConnection && (
          <ConnectionDetailsModal
            connection={selectedConnection}
            viewerRole="HR"
            busy={submitting}
            onClose={() => setSelectedConnection(null)}
            onCancel={(conn) => {
              setModalError('')
              setConfirmState({ action: 'cancel', connection: conn })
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
            targetName={confirmState.connection.collegeName}
            submitting={submitting}
            error={modalError}
            onClose={() => setConfirmState(null)}
            onConfirm={(note) => void handleConfirmAction(note)}
          />
        )}
      </main>
    </div>
  )
}

export default CollegeDirectory
