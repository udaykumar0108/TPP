import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  downloadMyVerificationDocument,
  fetchMyProvider,
  formatBytes,
  PROVIDER_STATUS_META,
  type ProviderDetail,
} from '../../services/providersApi'

export default function ProviderProfile() {
  const [provider, setProvider] = useState<ProviderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const data = await fetchMyProvider()
        if (active) setProvider(data)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load provider profile.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  async function handleDownloadDocument() {
    if (!provider?.verificationDocumentFileName) return
    setDownloading(true)
    setError('')
    try {
      const blob = await downloadMyVerificationDocument()
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = provider.verificationDocumentFileName
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download verification document.')
    } finally {
      setDownloading(false)
    }
  }

  return (
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Provider Profile</h1>
            <p className="text-sm text-slate-600">
              Organization details, permitted categories, and uploaded verification records.
            </p>
          </div>
          {provider && (
            <div className="flex gap-2">
              <Link
                to="/provider/verification"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Verification Status
              </Link>
              {['PENDING', 'NEEDS_CORRECTION', 'APPROVED'].includes(provider.status) && (
                <Link
                  to="/provider/profile/edit"
                  className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Edit Provider Details
                </Link>
              )}
            </div>
          )}
        </header>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading provider profile...
          </div>
        )}

        {!loading && provider && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {provider.organizationName}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{provider.providerType}</p>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${PROVIDER_STATUS_META[provider.status].badgeClass}`}
              >
                {PROVIDER_STATUS_META[provider.status].label}
              </span>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Official Email</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">{provider.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Phone</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">{provider.phone}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">Website</dt>
                <dd className="mt-1 text-sm text-slate-900">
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
                <dt className="text-xs font-medium uppercase text-slate-500">Location</dt>
                <dd className="mt-1 text-sm text-slate-900">
                  {[provider.address, provider.city, provider.state, provider.country]
                    .filter(Boolean)
                    .join(', ')}
                </dd>
              </div>
            </dl>

            <div className="mt-6">
              <p className="text-xs font-medium uppercase text-slate-500">
                Permitted Opportunity Categories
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

            <div className="mt-6">
              <p className="text-xs font-medium uppercase text-slate-500">Description</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                {provider.description || 'No description added yet.'}
              </p>
            </div>

            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Verification Document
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
                    disabled={downloading}
                    onClick={handleDownloadDocument}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                  >
                    {downloading ? 'Downloading...' : 'Download PDF'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
  )
}
