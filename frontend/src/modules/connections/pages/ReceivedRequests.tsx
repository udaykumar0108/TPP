import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../../services/api'
import { connectionStatusLabel } from '../types'
import type { ConnectionRequest, ConnectionStatus } from '../types'

type StatusFilter = 'ALL' | ConnectionStatus

const statusStyles: Record<ConnectionStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-slate-100 text-slate-700',
}

function ReceivedRequests() {
  const [requests, setRequests] = useState<ConnectionRequest[]>([])
  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [error, setError] = useState('')

  const load = async (signal?: AbortSignal) => {
    try {
      const data = await apiFetch<ConnectionRequest[]>('/api/connections/received', { signal })
      if (signal?.aborted) return
      setRequests(data)
      setError('')
    } catch (loadError) {
      if (signal?.aborted) return
      setError(loadError instanceof Error ? loadError.message : 'Unable to load received requests.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    apiFetch<ConnectionRequest[]>('/api/connections/received', { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setRequests(data)
        setError('')
        setLoading(false)
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return
        setError(loadError instanceof Error ? loadError.message : 'Unable to load received requests.')
        setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const filteredRequests = useMemo(
    () => filter === 'ALL' ? requests : requests.filter((request) => request.status === filter),
    [filter, requests],
  )

  const decide = async (requestId: number, decision: 'accept' | 'reject') => {
    const action = decision === 'accept' ? 'Accept' : 'Reject'
    if (!window.confirm(`${action} this connection request?`)) return
    try {
      setUpdatingId(requestId)
      setError('')
      const updated = await apiFetch<ConnectionRequest>(`/api/connections/${requestId}/${decision}`, {
        method: 'POST',
      })
      setRequests((current) => current.map((request) => request.id === requestId ? updated : request))
    } catch (decisionError) {
      setError(decisionError instanceof Error ? decisionError.message : `Unable to ${decision} request.`)
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-semibold tracking-wide text-blue-600">COLLEGE–HR CONNECTION</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Received requests</h1>
          <p className="mt-2 text-slate-500">Review connection requests addressed to your company.</p>
        </div>
        <Link to="/hr/connections" className="rounded-lg border border-blue-600 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50">
          Browse colleges
        </Link>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <h2 className="text-lg font-bold text-slate-900">Request history ({requests.length})</h2>
          <div className="flex items-center gap-2">
            <label htmlFor="received-status-filter" className="text-sm text-slate-600">Status</label>
            <select
              id="received-status-filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value as StatusFilter)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">All</option>
              <option value="PENDING">Pending</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <button type="button" onClick={() => { setLoading(true); void load() }} disabled={loading} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">
              Refresh
            </button>
          </div>
        </div>
        {loading ? (
          <p className="p-8 text-center text-slate-500">Loading requests…</p>
        ) : filteredRequests.length === 0 ? (
          <p className="p-8 text-center text-slate-500">No {filter === 'ALL' ? '' : `${connectionStatusLabel(filter)} `}requests found.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRequests.map((request) => (
              <article key={request.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">{request.college.collegeName}</h3>
                  <p className="mt-1 text-sm text-slate-600">{request.college.university ?? 'College'} · {[request.college.city, request.college.state].filter(Boolean).join(', ') || 'Location not provided'}</p>
                  {request.message && <p className="mt-2 max-w-2xl text-sm text-slate-600">{request.message}</p>}
                  <p className="mt-2 text-xs text-slate-500">Requested {new Date(request.requestedAt).toLocaleString()}</p>
                  {request.decidedAt && <p className="mt-1 text-xs text-slate-500">Decision {new Date(request.decidedAt).toLocaleString()}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${statusStyles[request.status]}`}>
                    {connectionStatusLabel(request.status)}
                  </span>
                  {request.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void decide(request.id, 'accept')}
                        disabled={updatingId === request.id}
                        className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        {updatingId === request.id ? 'Updating…' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void decide(request.id, 'reject')}
                        disabled={updatingId === request.id}
                        className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default ReceivedRequests
