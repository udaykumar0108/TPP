import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import {
  createMyOpportunity,
  deleteMyOpportunity,
  fetchMyProvider,
  listMyOpportunities,
  listMyParticipants,
  PROVIDER_STATUS_META,
  updateMyOpportunity,
  updateMyParticipant,
  type ProviderDetail,
  type ProviderOpportunity,
  type ProviderOpportunityMode,
  type ProviderOpportunityStatus,
  type ProviderParticipant,
} from '../../services/providersApi'

export default function ProviderOpportunities() {
  const [provider, setProvider] = useState<ProviderDetail | null>(null)
  const [opportunities, setOpportunities] = useState<ProviderOpportunity[]>([])
  const [participants, setParticipants] = useState<ProviderParticipant[]>([])
  const [selectedOpportunityForParticipants, setSelectedOpportunityForParticipants] =
    useState<ProviderOpportunity | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ProviderOpportunityStatus | ''>('')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [mode, setMode] = useState<ProviderOpportunityMode>('Online')
  const [location, setLocation] = useState('')
  const [deadline, setDeadline] = useState('')
  const [eligibility, setEligibility] = useState('')
  const [description, setDescription] = useState('')
  const [oppStatus, setOppStatus] = useState<ProviderOpportunityStatus>('Draft')
  const [saving, setSaving] = useState(false)

  const loadWorkspace = useCallback(async () => {
    try {
      const [prov, oppsPage] = await Promise.all([
        fetchMyProvider(),
        listMyOpportunities({
          search: search.trim() || undefined,
          status: statusFilter,
        }),
      ])
      setProvider(prov)
      setOpportunities(oppsPage.items)
      setError('')
      setCategory((current) => current || prov.categories[0] || '')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load opportunities.')
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter])

  useEffect(() => {
    let active = true
    Promise.all([
      fetchMyProvider(),
      listMyOpportunities({
        search: search.trim() || undefined,
        status: statusFilter,
      }),
    ])
      .then(([prov, oppsPage]) => {
        if (!active) return
        setProvider(prov)
        setOpportunities(oppsPage.items)
        setError('')
        setCategory((current) => current || prov.categories[0] || '')
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load opportunities.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [search, statusFilter])

  function openCreateForm() {
    setEditingId(null)
    setTitle('')
    setCategory(provider?.categories[0] ?? '')
    setMode('Online')
    setLocation('')
    setDeadline('')
    setEligibility('')
    setDescription('')
    setOppStatus('Draft')
    setShowForm(true)
  }

  function openEditForm(opp: ProviderOpportunity) {
    setEditingId(opp.id)
    setTitle(opp.title)
    setCategory(opp.category)
    setMode(opp.mode)
    setLocation(opp.location ?? '')
    setDeadline(opp.deadline ?? '')
    setEligibility(opp.eligibility ?? '')
    setDescription(opp.description)
    setOppStatus(opp.status)
    setShowForm(true)
  }

  async function handleSaveOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const payload = {
        title,
        category,
        mode,
        location: location.trim() || null,
        deadline: deadline || null,
        eligibility: eligibility.trim() || null,
        description,
        status: oppStatus,
      }
      if (editingId === null) {
        await createMyOpportunity(payload)
        setMessage('Opportunity created.')
      } else {
        await updateMyOpportunity(editingId, payload)
        setMessage('Opportunity updated.')
      }
      setShowForm(false)
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save opportunity.')
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusTransition(
    opp: ProviderOpportunity,
    nextStatus: ProviderOpportunityStatus,
  ) {
    setError('')
    setMessage('')
    try {
      await updateMyOpportunity(opp.id, { status: nextStatus })
      setMessage(`Opportunity "${opp.title}" marked as ${nextStatus}.`)
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.')
    }
  }

  async function handleDelete(opp: ProviderOpportunity) {
    if (!window.confirm(`Delete opportunity "${opp.title}"?`)) return
    setError('')
    setMessage('')
    try {
      await deleteMyOpportunity(opp.id)
      setMessage(`Opportunity "${opp.title}" deleted.`)
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete opportunity.')
    }
  }

  async function loadParticipantsFor(opp: ProviderOpportunity) {
    setSelectedOpportunityForParticipants(opp)
    setError('')
    try {
      const rows = await listMyParticipants(opp.id)
      setParticipants(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load participants.')
    }
  }

  async function handleParticipantStatus(
    part: ProviderParticipant,
    nextStatus: ProviderParticipant['status'],
  ) {
    setError('')
    try {
      const updated = await updateMyParticipant(part.id, {
        status: nextStatus,
        attended: nextStatus === 'Attended' || nextStatus === 'Completed' ? true : part.attended,
      })
      setParticipants((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update participant.')
    }
  }

  const isApproved = provider?.status === 'APPROVED'

  return (
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Provider Opportunity Management
            </h1>
            <p className="text-sm text-slate-600">
              Create, publish, and track participants for opportunities within your approved categories.
            </p>
          </div>
          {isApproved && (
            <button
              type="button"
              onClick={openCreateForm}
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              + New Opportunity
            </button>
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

        {!loading && provider && !isApproved && (
          <section
            className={`rounded-xl border p-6 ${PROVIDER_STATUS_META[provider.status].badgeClass}`}
          >
            <h2 className="text-base font-bold">
              Opportunity Publishing Locked ({PROVIDER_STATUS_META[provider.status].label})
            </h2>
            <p className="mt-1 text-sm">{PROVIDER_STATUS_META[provider.status].summary}</p>
            <div className="mt-4">
              <Link
                to="/provider/verification"
                className="inline-block rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Check Verification Status
              </Link>
            </div>
          </section>
        )}

        {isApproved && provider && (
          <>
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Permitted Categories:</span>
                  {provider.categories.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-800"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search title or location..."
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as ProviderOpportunityStatus | '')
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  >
                    <option value="">All Statuses</option>
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>
            </section>

            {showForm && (
              <form
                onSubmit={handleSaveOpportunity}
                className="space-y-4 rounded-xl border border-blue-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {editingId === null ? 'Create Opportunity' : 'Edit Opportunity'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="opp-title" className="block text-sm font-medium text-slate-700">
                      Title *
                    </label>
                    <input
                      id="opp-title"
                      type="text"
                      required
                      minLength={2}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Full-Stack Cloud Certification Bootcamp"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="opp-category" className="block text-sm font-medium text-slate-700">
                      Permitted Category *
                    </label>
                    <select
                      id="opp-category"
                      required
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {provider.categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="opp-mode" className="block text-sm font-medium text-slate-700">
                      Delivery Mode *
                    </label>
                    <select
                      id="opp-mode"
                      value={mode}
                      onChange={(e) => setMode(e.target.value as ProviderOpportunityMode)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Online">Online</option>
                      <option value="Offline">Offline</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="opp-status" className="block text-sm font-medium text-slate-700">
                      Status *
                    </label>
                    <select
                      id="opp-status"
                      value={oppStatus}
                      onChange={(e) =>
                        setOppStatus(e.target.value as ProviderOpportunityStatus)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Published">Published</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="opp-location" className="block text-sm font-medium text-slate-700">
                      Location / Venue
                    </label>
                    <input
                      id="opp-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Virtual / Hyderabad Campus"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="opp-deadline" className="block text-sm font-medium text-slate-700">
                      Registration Deadline
                    </label>
                    <input
                      id="opp-deadline"
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="opp-eligibility" className="block text-sm font-medium text-slate-700">
                    Eligibility Criteria
                  </label>
                  <input
                    id="opp-eligibility"
                    type="text"
                    value={eligibility}
                    onChange={(e) => setEligibility(e.target.value)}
                    placeholder="B.Tech / MCA 2026 & 2027 batches"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="opp-description" className="block text-sm font-medium text-slate-700">
                    Description *
                  </label>
                  <textarea
                    id="opp-description"
                    rows={3}
                    required
                    minLength={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-900 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editingId === null ? 'Create Opportunity' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            <section className="space-y-3">
              {loading ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Loading opportunities...
                </div>
              ) : opportunities.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No opportunities found matching your filters.
                </div>
              ) : (
                opportunities.map((opp) => (
                  <div
                    key={opp.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold text-slate-900">
                            {opp.title}
                          </h3>
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                            {opp.category}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {opp.mode}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              opp.status === 'Published'
                                ? 'bg-emerald-50 text-emerald-700'
                                : opp.status === 'Closed'
                                  ? 'bg-slate-200 text-slate-700'
                                  : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {opp.status}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">{opp.description}</p>
                        <p className="mt-2 text-xs text-slate-500">
                          {opp.location ? `Location: ${opp.location} · ` : ''}
                          {opp.deadline ? `Deadline: ${opp.deadline} · ` : ''}
                          Participants: {opp.participantsCount}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(opp)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        {opp.status !== 'Published' && (
                          <button
                            type="button"
                            onClick={() => void handleStatusTransition(opp, 'Published')}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Publish
                          </button>
                        )}
                        {opp.status === 'Published' && (
                          <button
                            type="button"
                            onClick={() => void handleStatusTransition(opp, 'Closed')}
                            className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            Close
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void loadParticipantsFor(opp)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                        >
                          Participants ({opp.participantsCount})
                        </button>
                        {opp.participantsCount === 0 && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(opp)}
                            className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </section>

            {selectedOpportunityForParticipants && (
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Participants — {selectedOpportunityForParticipants.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Scoped strictly to your provider organization&apos;s opportunity records.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOpportunityForParticipants(null)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Close Panel
                  </button>
                </div>

                {participants.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No students have enrolled in this opportunity yet.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                      <thead>
                        <tr className="text-xs uppercase text-slate-500">
                          <th className="py-2 pr-4">Student</th>
                          <th className="py-2 pr-4">College / Branch</th>
                          <th className="py-2 pr-4">Status</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {participants.map((part) => (
                          <tr key={part.id}>
                            <td className="py-2.5 pr-4">
                              <p className="font-medium text-slate-900">{part.studentName}</p>
                              <p className="text-xs text-slate-500">{part.studentEmail}</p>
                            </td>
                            <td className="py-2.5 pr-4 text-xs text-slate-600">
                              {part.collegeName || '—'} · {part.studentBranch || '—'}
                            </td>
                            <td className="py-2.5 pr-4 text-xs font-semibold text-slate-800">
                              {part.status}
                            </td>
                            <td className="py-2.5">
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleParticipantStatus(part, 'Attended')}
                                  className="rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  Mark Attended
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleParticipantStatus(part, 'Completed')}
                                  className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                                >
                                  Complete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
  )
}
