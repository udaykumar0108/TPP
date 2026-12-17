import { useCallback, useEffect, useState } from 'react'
import { apiFetch, apiFetchBlob } from '../../services/api'

type OrganizationKind = 'colleges' | 'companies'
type Organization = {
  id: number
  collegeName?: string
  companyName?: string
  city?: string
  state?: string
  industry?: string
  status?: string
  organizationVerificationStatus?: string
  verificationDocumentFileName?: string | null
}
type VerificationEvent = {
  id: number
  action: string
  previousStatus: string | null
  newStatus: string
  notes: string | null
  adminName: string
  createdAt: string
}
type ApiOrganization = {
  id: number
  college_name?: string
  company_name?: string
  city?: string
  state?: string
  industry?: string
  status: string
}
type OrganizationListResponse = {
  total: number
  colleges?: ApiOrganization[]
  companies?: ApiOrganization[]
}
type ApiVerificationEvent = {
  id: number
  action: string
  previous_status: string | null
  new_status: string
  notes: string | null
  reviewed_by: string | null
  reviewed_at: string
}

function mapStatus(status: string) {
  switch (status) {
    case 'PENDING_APPROVAL':
      return 'Pending'
    case 'CORRECTIONS_REQUIRED':
      return 'Corrections Required'
    case 'APPROVED':
      return 'Approved'
    case 'REJECTED':
      return 'Rejected'
    default:
      return status
  }
}

function mapOrganization(item: ApiOrganization): Organization {
  return {
    id: item.id,
    collegeName: item.college_name,
    companyName: item.company_name,
    city: item.city,
    state: item.state,
    industry: item.industry,
    status: mapStatus(item.status),
  }
}

export default function AdminVerificationQueue({ kind }: { kind: OrganizationKind }) {
  const [items, setItems] = useState<Organization[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [busyId, setBusyId] = useState<number | null>(null)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [history, setHistory] = useState<Record<number, VerificationEvent[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const title = kind === 'colleges' ? 'College verification' : 'Company verification'
  const apiPath = `/api/admin/${kind}`

  const load = useCallback(
    async () => {
      const response = await apiFetch<OrganizationListResponse>(`${apiPath}?page=${page}&limit=25`)
      const records = kind === 'colleges' ? response.colleges : response.companies
      if (!Array.isArray(records)) {
        throw new Error('The verification queue returned an invalid response.')
      }
      return { items: records.map(mapOrganization), total: response.total }
    },
    [apiPath, kind, page],
  )

  useEffect(() => {
    let active = true
    load()
      .then((result) => {
        if (!active) return
        setItems(result.items)
        setTotal(result.total)
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Verification queue could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [load])

  const review = async (item: Organization, action: 'approve' | 'reject' | 'request-corrections') => {
    setBusyId(item.id)
    setLoading(true)
    setError('')
    try {
      const requiresNotes = action !== 'approve'
      await apiFetch(`${apiPath}/${item.id}/${action}`, {
        method: 'POST',
        ...(requiresNotes ? { body: JSON.stringify({ notes: notes[item.id] ?? '' }) } : {}),
      })
      setNotes((current) => ({ ...current, [item.id]: '' }))
      const result = await load()
      setItems(result.items)
      setTotal(result.total)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Verification decision failed.')
    } finally {
      setBusyId(null)
      setLoading(false)
    }
  }

  const downloadDocument = async (id: number, name: string) => {
    setBusyId(id)
    setError('')
    try {
      const blob = await apiFetchBlob(`${apiPath}/${id}/verification-document`)
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = name
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Verification document could not be retrieved.')
    } finally {
      setBusyId(null)
    }
  }

  const toggleHistory = async (id: number) => {
    if (expandedId === id) {
      setExpandedId(null)
      return
    }
    setExpandedId(id)
    if (history[id]) return
    try {
      const detail = await apiFetch<{ verification_history: ApiVerificationEvent[] }>(`${apiPath}/${id}`)
      if (!Array.isArray(detail.verification_history)) {
        throw new Error('The verification history returned an invalid response.')
      }
      const events = detail.verification_history.map((entry) => ({
        id: entry.id,
        action: entry.action,
        previousStatus: entry.previous_status,
        newStatus: entry.new_status,
        notes: entry.notes,
        adminName: entry.reviewed_by ?? 'Administrator',
        createdAt: entry.reviewed_at,
      }))
      setHistory((current) => ({ ...current, [id]: events }))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Verification history could not be loaded.')
    }
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
        <p className="mt-1 text-slate-600">Decisions are recorded with the reviewer and notes for the verification history.</p>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {loading && <p className="rounded-lg bg-white p-5 text-slate-600">Loading verification records...</p>}
      {!loading && items.length === 0 && <p className="rounded-lg bg-white p-5 text-slate-600">No organizations found.</p>}
      <div className="space-y-4">
        {items.map((item) => {
          const name = item.collegeName ?? item.companyName ?? `Organization ${item.id}`
          const currentStatus = item.organizationVerificationStatus ?? item.status ?? 'Pending'
          const reviewable = currentStatus === 'Pending' || currentStatus === 'Corrections Required'
          return (
            <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{name}</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {kind === 'colleges' ? [item.city, item.state].filter(Boolean).join(', ') : item.industry}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">{currentStatus}</span>
              </div>
              <button type="button" onClick={() => void toggleHistory(item.id)} className="mt-3 text-sm font-semibold text-blue-700 hover:underline">
                {expandedId === item.id ? 'Hide verification history' : 'View verification history'}
              </button>
              {expandedId === item.id && (
                <ol className="mt-3 space-y-3 border-l-2 border-slate-200 pl-4">
                  {(history[item.id] ?? []).length === 0 && <li className="text-sm text-slate-500">No prior verification decisions.</li>}
                  {(history[item.id] ?? []).map((entry) => (
                    <li key={entry.id} className="text-sm text-slate-700">
                      <p className="font-semibold">{entry.action}: {entry.previousStatus ?? 'New'} to {entry.newStatus}</p>
                      <p>{entry.adminName} · {new Date(entry.createdAt).toLocaleString()}</p>
                      {entry.notes && <p className="mt-1 whitespace-pre-wrap">{entry.notes}</p>}
                    </li>
                  ))}
                </ol>
              )}
              {item.verificationDocumentFileName && (
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void downloadDocument(item.id, item.verificationDocumentFileName ?? 'verification.pdf')}
                  className="mt-4 text-sm font-semibold text-blue-700 hover:underline disabled:opacity-60"
                >
                  Download private verification document
                </button>
              )}
              {reviewable && (
                <div className="mt-4 space-y-3">
                  <label className="block text-sm font-medium text-slate-700">
                    Review notes (required for rejection or correction request)
                    <textarea
                      value={notes[item.id] ?? ''}
                      onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))}
                      rows={2}
                      maxLength={2000}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button disabled={busyId === item.id} onClick={() => void review(item, 'approve')} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Approve</button>
                    <button disabled={busyId === item.id || (notes[item.id] ?? '').trim().length < 5} onClick={() => void review(item, 'request-corrections')} className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Request corrections</button>
                    <button disabled={busyId === item.id || (notes[item.id] ?? '').trim().length < 5} onClick={() => void review(item, 'reject')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Reject</button>
                  </div>
                </div>
              )}
            </article>
          )
        })}
      </div>
      {total > 25 && (
        <div className="flex items-center justify-between">
          <button disabled={page <= 1} onClick={() => { setError(''); setLoading(true); setPage((current) => current - 1) }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-600">Page {page} of {Math.ceil(total / 25)}</span>
          <button disabled={page >= Math.ceil(total / 25)} onClick={() => { setError(''); setLoading(true); setPage((current) => current + 1) }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:opacity-50">Next</button>
        </div>
      )}
    </section>
  )
}
