import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiFetch } from '../../../services/api'
import type { ConnectionCompany, ConnectionRequest } from '../types'

function SendConnectionRequest() {
  const { companyId } = useParams()
  const navigate = useNavigate()
  const [company, setCompany] = useState<ConnectionCompany | null>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const id = Number(companyId)
    if (!Number.isSafeInteger(id) || id < 1) return () => controller.abort()

    apiFetch<ConnectionCompany>(`/api/connections/companies/${id}`, { signal: controller.signal })
      .then(setCompany)
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load company details.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [companyId])

  const validCompanyId = Number.isSafeInteger(Number(companyId)) && Number(companyId) > 0

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const id = Number(companyId)
    if (!company || !Number.isSafeInteger(id) || id < 1) return

    try {
      setSubmitting(true)
      setError('')
      await apiFetch<ConnectionRequest>('/api/connections', {
        method: 'POST',
        body: JSON.stringify({ companyId: id, message: message.trim() || null }),
      })
      navigate('/tpo/hr-connections/sent')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to send connection request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to={company ? `/tpo/hr-connections/companies/${company.id}` : '/tpo/hr-connections'}
        className="font-semibold text-blue-700 hover:text-blue-900"
      >
        ← Back to company
      </Link>
      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="font-semibold tracking-wide text-blue-600">COLLEGE–HR CONNECTION</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Send connection request</h1>
        {!validCompanyId && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">Invalid company identifier.</p>}
        {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
        {validCompanyId && loading ? (
          <p className="py-8 text-slate-500">Loading company…</p>
        ) : validCompanyId && company ? (
          <form onSubmit={submit} className="mt-6 space-y-5">
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="font-semibold text-slate-900">{company.companyName}</p>
              <p className="mt-1 text-sm text-slate-600">{company.industry} · {company.headquarters}, {company.country}</p>
            </div>
            <label className="block">
              <span className="font-medium text-slate-700">Message (optional)</span>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={2000}
                rows={5}
                placeholder="Introduce your college and the partnership you would like to discuss."
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
              <span className="mt-1 block text-right text-xs text-slate-500">{message.length}/2000</span>
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Sending…' : 'Send request'}
            </button>
          </form>
        ) : null}
      </section>
    </div>
  )
}

export default SendConnectionRequest
