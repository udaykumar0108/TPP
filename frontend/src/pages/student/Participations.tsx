import { useEffect, useState } from 'react'
import { apiFetch } from '../../services/api'

type Participation = {
  id: number
  opportunityType: string
  opportunityId: number
  status: string
  attended: boolean
  completedAt: string | null
  certificateReference: string | null
}

export default function Participations() {
  const [items, setItems] = useState<Participation[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    apiFetch<Participation[]>('/api/students/me/participations')
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Unable to load participations'))
  }, [])
  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">My Participations</h1>
        <p className="mt-1 text-slate-600">Track registrations, attendance, completion and certificates.</p>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {items.length === 0 && !error && <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">No participations yet.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold uppercase text-blue-700">{item.opportunityType}</p>
            <h2 className="mt-1 font-semibold text-slate-900">Opportunity #{item.opportunityId}</h2>
            <p className="mt-3 text-sm text-slate-600">Status: {item.status}</p>
            <p className="mt-1 text-sm text-slate-600">Attendance: {item.attended ? 'Present' : 'Not recorded'}</p>
            {item.certificateReference && <p className="mt-1 text-sm text-slate-600">Certificate: {item.certificateReference}</p>}
          </article>
        ))}
      </div>
    </section>
  )
}
