import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch, apiFetchPage } from '../services/api'
import type { ProviderOpportunity } from '../services/providersApi'

type Application = { id: number; student_name: string; job_title: string; status: string }

export default function DashboardActivity({ student }: { student: boolean }) {
  const [applications, setApplications] = useState<Application[]>([])
  const [offers, setOffers] = useState<ProviderOpportunity[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    setLoading(true)
    setError('')
    async function load() {
      if (student) {
        const result = await apiFetchPage<ProviderOpportunity[]>(
          '/api/providers/opportunities?pageSize=5&page=' + page,
        )
        if (current) {
          setOffers(result.items)
          setTotal(result.total)
        }
      } else {
        const result = await apiFetch<{ recent_applications: Application[] }>('/api/tpo/dashboard/')
        if (current) setApplications(result.recent_applications)
      }
    }
    load().catch((err) => {
      if (current) setError(err.message || 'Could not load activity')
    }).finally(() => {
      if (current) setLoading(false)
    })
    return () => { current = false }
  }, [student, page, reload])

  async function register(id: number) {
    setBusy(id)
    setError('')
    try {
      await apiFetch('/api/opportunities/' + id + '/register', { method: 'POST' })
      setReload(value => value + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-live="polite">
      <h3 className="mb-3 text-lg font-bold">{student ? 'Provider opportunities' : 'Recent applications'}</h3>
      {error && <p role="alert">{error} <button onClick={() => setReload(v => v + 1)}>Retry</button></p>}
      {loading ? <p>Loading…</p> : student ? (
        <>
          {offers.map(offer => (
            <article key={offer.id} className="space-y-2 border-t border-slate-200 py-4">
              <h4 className="font-semibold">{offer.title}</h4>
              <p className="text-sm text-slate-600">
                {[offer.providerName, offer.category, offer.mode, offer.location].filter(Boolean).join(' · ')}
              </p>
              <p>{offer.description}</p>
              {offer.eligibility && <p>Eligibility · {offer.eligibility}</p>}
              {offer.deadline && <p>Apply by {offer.deadline}</p>}
              {offer.participationStatus ? <strong>{offer.participationStatus}</strong> :
                offer.deadline && offer.deadline < new Date().toISOString().slice(0, 10) ?
                  <span>Registration closed</span> :
                  <button disabled={busy !== null} onClick={() => register(offer.id)}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-white transition hover:bg-slate-700 disabled:opacity-50">
                    {busy === offer.id ? 'Registering…' : 'Register'}
                  </button>}
            </article>
          ))}
          {!offers.length && !error && <p>No published opportunities yet.</p>}
          {(total > 5 || page > 1) && <div className="flex justify-between">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <button disabled={page * 5 >= total} onClick={() => setPage(page + 1)}>Next</button>
          </div>}
        </>
      ) : (
        <>
          {applications.map(item => <p className="border-t py-3" key={item.id}>
            {item.student_name} · {item.job_title} · {item.status}
          </p>)}
          {!applications.length && !error && <p>No applications yet.</p>}
          <Link className="mt-3 inline-block font-semibold underline" to="/tpo/college-jobs">View college jobs</Link>
        </>
      )}
    </section>
  )
}
