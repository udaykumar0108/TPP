import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  fetchMyProvider,
  listMyOpportunities,
  listMyParticipants,
  PROVIDER_STATUS_META,
  type ProviderDetail,
  type ProviderOpportunity,
  type ProviderParticipant,
} from '../../services/providersApi'

export default function ProviderDashboard() {
  const [provider, setProvider] = useState<ProviderDetail | null>(null)
  const [opportunities, setOpportunities] = useState<ProviderOpportunity[]>([])
  const [participants, setParticipants] = useState<ProviderParticipant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [prov, oppsPage, partList] = await Promise.all([
          fetchMyProvider(),
          listMyOpportunities({ pageSize: 5 }),
          listMyParticipants(),
        ])
        if (!active) return
        setProvider(prov)
        setOpportunities(oppsPage.items)
        setParticipants(partList)
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Unable to load provider dashboard.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  const statusMeta = provider ? PROVIDER_STATUS_META[provider.status] : null

  return (
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {provider ? provider.organizationName : 'Provider Dashboard'}
            </h2>
            <p className="text-sm text-slate-600">
              Manage your organization profile, verification status, and permitted opportunities.
            </p>
          </div>
          {provider && statusMeta && (
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          )}
        </header>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading provider workspace...
          </div>
        )}

        {!loading && provider && statusMeta && (
          <>
            <section className={`rounded-xl border p-4 ${statusMeta.badgeClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">
                    Verification Status: {statusMeta.label}
                  </h2>
                  <p className="mt-1 text-xs">{statusMeta.summary}</p>
                  {provider.latestReviewNotes && (
                    <p className="mt-1 text-xs font-medium">
                      Admin Notes: {provider.latestReviewNotes}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Link
                    to="/provider/verification"
                    className="rounded-lg bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:bg-white"
                  >
                    View Verification
                  </Link>
                  {(provider.status === 'PENDING' ||
                    provider.status === 'NEEDS_CORRECTION' ||
                    provider.status === 'APPROVED') && (
                    <Link
                      to="/provider/profile/edit"
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Edit Details
                    </Link>
                  )}
                </div>
              </div>
            </section>

            <section className="desk-metrics grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Provider Type
                </p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {provider.providerType}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Permitted Categories
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {provider.categories.length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Total Opportunities
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {provider.opportunitiesCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {provider.publishedOpportunitiesCount} published
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Enrolled Participants
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {participants.length}
                </p>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-800">
                Permitted Opportunity Categories
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {provider.categories.map((cat) => (
                  <span
                    key={cat}
                    className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">
                    Recent Opportunities
                  </h2>
                  <Link
                    to="/provider/opportunities"
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Manage Opportunities →
                  </Link>
                </div>
                {opportunities.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    {provider.status === 'APPROVED'
                      ? 'No opportunities created yet. Head to Manage Opportunities to publish your first listing.'
                      : 'Opportunity publishing unlocks once your organization is approved.'}
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {opportunities.map((opp) => (
                      <li key={opp.id} className="flex items-center justify-between py-2.5 text-sm">
                        <div>
                          <p className="font-medium text-slate-900">{opp.title}</p>
                          <p className="text-xs text-slate-500">
                            {opp.category} · {opp.mode}
                          </p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {opp.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-semibold text-slate-900">Quick Navigation</h2>
                <div className="mt-3 grid gap-2.5">
                  <Link
                    to="/provider/profile"
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm hover:border-blue-400 hover:bg-blue-50"
                  >
                    <span className="font-medium text-slate-800">Provider Profile</span>
                    <span className="text-slate-400">→</span>
                  </Link>
                  <Link
                    to="/provider/verification"
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm hover:border-blue-400 hover:bg-blue-50"
                  >
                    <span className="font-medium text-slate-800">Verification Status &amp; Docs</span>
                    <span className="text-slate-400">→</span>
                  </Link>
                  <Link
                    to="/provider/opportunities"
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm hover:border-blue-400 hover:bg-blue-50"
                  >
                    <span className="font-medium text-slate-800">Provider Opportunity Management</span>
                    <span className="text-slate-400">→</span>
                  </Link>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
  )
}
