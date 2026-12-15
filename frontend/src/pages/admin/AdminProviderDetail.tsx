import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import {
  adminApproveProvider,
  adminDownloadProviderDocument,
  adminGetProvider,
  adminRejectProvider,
  adminRequestProviderCorrections,
  adminUpdateProviderStatus,
  formatBytes,
  PROVIDER_STATUS_META,
  type ProviderDetail,
} from '../../services/providersApi'

export default function AdminProviderDetail() {
  const { providerId } = useParams<{ providerId: string }>()
  const numericId = Number(providerId)

  const [provider, setProvider] = useState<ProviderDetail | null>(null)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!Number.isFinite(numericId) || numericId <= 0) {
      return
    }
    let active = true
    adminGetProvider(numericId)
      .then((detail) => {
        if (!active) return
        setProvider(detail)
        setError('')
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load provider details.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [numericId])

  async function runAction(
    actionType: 'approve' | 'reject' | 'corrections' | 'suspend' | 'disable',
  ) {
    if (!provider) return
    setError('')
    setMessage('')

    const trimmed = notes.trim()
    if (actionType !== 'approve' && !trimmed) {
      setError('Please enter review notes or a reason before submitting this action.')
      return
    }

    setActing(true)
    try {
      let updated: ProviderDetail
      if (actionType === 'approve') {
        updated = await adminApproveProvider(provider.id, trimmed || undefined)
        setMessage('Provider approved successfully.')
      } else if (actionType === 'reject') {
        updated = await adminRejectProvider(provider.id, trimmed)
        setMessage('Provider rejected.')
      } else if (actionType === 'corrections') {
        updated = await adminRequestProviderCorrections(provider.id, trimmed)
        setMessage('Correction request sent to provider.')
      } else if (actionType === 'suspend') {
        updated = await adminUpdateProviderStatus(provider.id, 'SUSPENDED', trimmed)
        setMessage('Provider suspended.')
      } else {
        updated = await adminUpdateProviderStatus(provider.id, 'DISABLED', trimmed)
        setMessage('Provider disabled.')
      }
      setProvider(updated)
      setNotes('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete verification action.')
    } finally {
      setActing(false)
    }
  }

  async function handleDownloadDocument() {
    if (!provider?.verificationDocumentFileName) return
    setError('')
    try {
      const blob = await adminDownloadProviderDocument(provider.id)
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = provider.verificationDocumentFileName
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download verification PDF.')
    }
  }

  return (
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {provider ? provider.organizationName : 'Provider Review'}
            </h1>
            <p className="text-sm text-slate-600">
              Inspect organization details, verification document, and moderation history.
            </p>
          </div>
          <Link
            to="/admin/providers"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Provider Queue
          </Link>
        </header>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {message}
          </div>
        )}

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading provider details...
          </div>
        )}

        {!loading && provider && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {provider.organizationName}
                    </h2>
                    <p className="text-sm text-slate-600">{provider.providerType}</p>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${PROVIDER_STATUS_META[provider.status].badgeClass}`}
                  >
                    {PROVIDER_STATUS_META[provider.status].label} ({provider.status})
                  </span>
                </div>

                <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
                  <div>
                    <dt className="text-xs font-medium uppercase text-slate-500">Email</dt>
                    <dd className="mt-1 font-medium text-slate-900">{provider.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase text-slate-500">Phone</dt>
                    <dd className="mt-1 font-medium text-slate-900">{provider.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase text-slate-500">Website</dt>
                    <dd className="mt-1 text-slate-900">
                      {provider.website ? (
                        <a
                          href={provider.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-700 hover:underline"
                        >
                          {provider.website}
                        </a>
                      ) : (
                        'Not provided'
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase text-slate-500">
                      Opportunities
                    </dt>
                    <dd className="mt-1 text-slate-900">
                      {provider.opportunitiesCount} total ({provider.publishedOpportunitiesCount}{' '}
                      published)
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium uppercase text-slate-500">Address</dt>
                    <dd className="mt-1 text-slate-900">
                      {[provider.address, provider.city, provider.state, provider.country]
                        .filter(Boolean)
                        .join(', ')}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5">
                  <p className="text-xs font-medium uppercase text-slate-500">
                    Permitted Categories
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {provider.categories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>

                {provider.description && (
                  <div className="mt-5">
                    <p className="text-xs font-medium uppercase text-slate-500">
                      Organization Description
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                      {provider.description}
                    </p>
                  </div>
                )}

                <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-500">
                        Submitted Verification Document
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {provider.verificationDocumentFileName
                          ? `${provider.verificationDocumentFileName} (${formatBytes(provider.verificationDocumentSizeBytes)})`
                          : 'No verification document uploaded yet.'}
                      </p>
                    </div>
                    {provider.verificationDocumentFileName && (
                      <button
                        type="button"
                        onClick={handleDownloadDocument}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Download PDF
                      </button>
                    )}
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-semibold text-slate-900">
                  Verification History
                </h2>
                {provider.verificationHistory.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    No moderation decisions recorded yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {provider.verificationHistory.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {item.action}
                          </span>
                          <span className="text-xs text-slate-500">
                            {new Date(item.createdAt).toLocaleString()} · {item.adminName}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {item.previousStatus || 'Initial'} → {item.newStatus}
                        </p>
                        {item.notes && <p className="mt-1.5 text-slate-800">{item.notes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <aside className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-semibold text-slate-900">
                  Administrator Review Actions
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Enter review feedback or suspension reason below. Notes are required for Reject, Request Corrections, Suspend, and Disable.
                </p>

                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter review notes or correction instructions..."
                  className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />

                <div className="mt-4 space-y-2.5">
                  {['PENDING', 'NEEDS_CORRECTION', 'REJECTED', 'SUSPENDED'].includes(
                    provider.status,
                  ) && (
                    <button
                      type="button"
                      disabled={acting}
                      onClick={() => void runAction('approve')}
                      className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Approve Provider
                    </button>
                  )}

                  {provider.status === 'DISABLED' && (
                    <button
                      type="button"
                      disabled={acting}
                      onClick={() =>
                        void adminUpdateProviderStatus(
                          provider.id,
                          'APPROVED',
                          notes.trim() || 'Reactivated by administrator.',
                        ).then((updated) => {
                          setProvider(updated)
                          setNotes('')
                          setMessage('Provider reactivated to APPROVED.')
                        })
                      }
                      className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Reactivate &amp; Approve
                    </button>
                  )}

                  {['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].includes(
                    provider.status,
                  ) && (
                    <button
                      type="button"
                      disabled={acting}
                      onClick={() => void runAction('corrections')}
                      className="w-full rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                    >
                      Request Corrections
                    </button>
                  )}

                  {['PENDING', 'NEEDS_CORRECTION', 'APPROVED', 'SUSPENDED'].includes(
                    provider.status,
                  ) && (
                    <button
                      type="button"
                      disabled={acting}
                      onClick={() => void runAction('reject')}
                      className="w-full rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      Reject Provider
                    </button>
                  )}

                  {provider.status === 'APPROVED' && (
                    <button
                      type="button"
                      disabled={acting}
                      onClick={() => void runAction('suspend')}
                      className="w-full rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
                    >
                      Suspend Provider
                    </button>
                  )}

                  {provider.status !== 'DISABLED' && (
                    <button
                      type="button"
                      disabled={acting}
                      onClick={() => void runAction('disable')}
                      className="w-full rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-60"
                    >
                      Disable Provider Account
                    </button>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
  )
}
