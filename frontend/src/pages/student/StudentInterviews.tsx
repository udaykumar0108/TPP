import { useEffect, useState } from 'react'
import { apiFetch } from '../../services/api'

type Interview = {
  id: number
  applicationId: number
  studentName: string
  jobTitle: string
  companyName: string
  roundName: string
  startsAt: string
  endsAt: string | null
  mode: string
  meetingDetails: string | null
  interviewer: string | null
  status: string
}

function formatDate(value: string) {
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function StudentInterviews() {
  const [items, setItems] = useState<Interview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch<Interview[]>('/api/interviews')
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Unable to load interviews'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">My Interviews</h1>
        <p className="mt-1 text-slate-600">View scheduled, rescheduled, completed and cancelled interviews.</p>
      </header>
      {loading && <p className="text-slate-600">Loading interviews...</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">You have no interviews scheduled.</p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {items.map((interview) => (
          <article key={interview.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{interview.jobTitle}</h2>
                <p className="mt-1 font-medium text-blue-700">{interview.companyName}</p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">{interview.status}</span>
            </div>
            <dl className="mt-4 space-y-2 text-sm text-slate-700">
              <div><dt className="font-semibold">Round</dt><dd>{interview.roundName}</dd></div>
              <div><dt className="font-semibold">Starts</dt><dd>{formatDate(interview.startsAt)}</dd></div>
              {interview.endsAt && <div><dt className="font-semibold">Ends</dt><dd>{formatDate(interview.endsAt)}</dd></div>}
              <div><dt className="font-semibold">Mode</dt><dd>{interview.mode}</dd></div>
              {interview.meetingDetails && <div><dt className="font-semibold">Meeting details</dt><dd className="break-all">{interview.meetingDetails}</dd></div>}
              {interview.interviewer && <div><dt className="font-semibold">Interviewer</dt><dd>{interview.interviewer}</dd></div>}
            </dl>
          </article>
        ))}
      </div>
    </section>
  )
}
