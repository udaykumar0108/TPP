import { useEffect, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'

import {
  downloadMyVerificationDocument,
  fetchMyProvider,
  formatBytes,
  PROVIDER_STATUS_META,
  uploadMyVerificationDocument,
  type ProviderDetail,
} from '../../services/providersApi'

export default function ProviderVerificationStatus() {
  const [provider, setProvider] = useState<ProviderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const data = await fetchMyProvider()
        if (active) setProvider(data)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load verification details.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    setMessage('')

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF document.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size cannot exceed 10 MB.')
      return
    }

    setUploading(true)
    try {
      const updated = await uploadMyVerificationDocument(file)
      setProvider(updated)
      setMessage('Verification document uploaded successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload verification document.')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  async function handleDownload() {
    if (!provider?.verificationDocumentFileName) return
    try {
      const blob = await downloadMyVerificationDocument()
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = provider.verificationDocumentFileName
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download verification PDF.')
    }
  }

  const canUpload =
    provider !== null && ['PENDING', 'NEEDS_CORRECTION', 'APPROVED'].includes(provider.status)

  return (
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Provider Verification Status
            </h1>
            <p className="text-sm text-slate-600">
              Track administrator review decisions, upload verification documents, and view audit history.
            </p>
          </div>
          {provider && provider.status === 'NEEDS_CORRECTION' && (
            <Link
              to="/provider/profile/edit"
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
            >
              Update Details &amp; Resubmit
            </Link>
          )}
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
            Loading verification status...
          </div>
        )}

        {!loading && provider && (
          <>
            <section
              className={`rounded-xl border p-6 ${PROVIDER_STATUS_META[provider.status].badgeClass}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide">
                    Current Status
                  </p>
                  <h2 className="mt-1 text-xl font-bold">
                    {PROVIDER_STATUS_META[provider.status].label} ({provider.status})
                  </h2>
                  <p className="mt-1 text-sm">
                    {PROVIDER_STATUS_META[provider.status].summary}
                  </p>
                </div>
                {provider.status === 'APPROVED' && (
                  <Link
                    to="/provider/opportunities"
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                  >
                    Manage Opportunities
                  </Link>
                )}
              </div>

              {provider.latestReviewNotes && (
                <div className="mt-4 rounded-lg bg-white/80 p-3 text-sm text-slate-800">
                  <span className="font-semibold">Latest Review Feedback: </span>
                  {provider.latestReviewNotes}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Verification Document (PDF)
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Upload registration certificates, accreditation proofs, or partnership authorization documents (PDF up to 10 MB).
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {provider.verificationDocumentFileName
                      ? provider.verificationDocumentFileName
                      : 'No verification document uploaded yet.'}
                  </p>
                  {provider.verificationDocumentSizeBytes && (
                    <p className="text-xs text-slate-500">
                      Size: {formatBytes(provider.verificationDocumentSizeBytes)}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {provider.verificationDocumentFileName && (
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Download Current PDF
                    </button>
                  )}
                  {canUpload && (
                    <label className="cursor-pointer rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800">
                      {uploading ? 'Uploading...' : provider.verificationDocumentFileName ? 'Replace PDF' : 'Upload PDF'}
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        disabled={uploading}
                        onChange={handleFileUpload}
                        className="sr-only"
                      />
                    </label>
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
                  No administrator actions have been recorded yet.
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
                          {new Date(item.createdAt).toLocaleString()} · Reviewed by {item.adminName}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Status: {item.previousStatus || 'None'} → {item.newStatus}
                      </p>
                      {item.notes && (
                        <p className="mt-1.5 text-sm text-slate-800">{item.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
  )
}
