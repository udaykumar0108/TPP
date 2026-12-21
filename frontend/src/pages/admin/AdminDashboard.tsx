import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../services/api'

type AdminStats = {
  total_users: number
  total_colleges: number
  pending_colleges: number
  total_companies: number
  pending_companies: number
  active_users: number
}

type StatisticDetail = {
  key: keyof AdminStats
  label: string
  icon: string
  tone: string
  to?: string
}

const statisticDetails: StatisticDetail[] = [
  { key: 'total_users', label: 'Total users', icon: '👥', tone: 'bg-blue-50 text-blue-700', to: '/admin/users' },
  { key: 'total_colleges', label: 'Colleges', icon: '🏫', tone: 'bg-violet-50 text-violet-700' },
  { key: 'pending_colleges', label: 'Colleges awaiting review', icon: '⏳', tone: 'bg-amber-50 text-amber-700' },
  { key: 'total_companies', label: 'Companies', icon: '🏢', tone: 'bg-emerald-50 text-emerald-700' },
  { key: 'pending_companies', label: 'Companies awaiting review', icon: '🗂️', tone: 'bg-orange-50 text-orange-700' },
  { key: 'active_users', label: 'Active users', icon: '🎓', tone: 'bg-teal-50 text-teal-700' },
] as const

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch<AdminStats>('/api/admin/dashboard/stats')
      .then(setStats)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Dashboard could not be loaded.'))
  }, [])

  return (
    <section className="space-y-7">
      <h2 className="desk-heading">Platform overview</h2>

      {error && (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </p>
      )}
      {!stats && !error && (
        <div role="status" aria-label="Loading platform statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="h-4 w-32 rounded bg-slate-200" />
              <div className="mt-5 h-8 w-16 rounded bg-slate-200" />
              <span className="sr-only">Loading platform statistics...</span>
            </div>
          ))}
        </div>
      )}
      {stats && (
        <div className="desk-metrics grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {statisticDetails.map((stat) => {
            const contents = (
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-600">{stat.label}</p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{stats[stat.key]}</p>
                </div>
                <span aria-hidden="true" className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg ${stat.tone}`}>
                  {stat.icon}
                </span>
              </div>
            )

            return stat.to ? (
              <Link
                key={stat.key}
                to={stat.to}
                aria-label={`View ${stat.label.toLowerCase()}`}
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 sm:p-6"
              >
                {contents}
              </Link>
            ) : (
              <article key={stat.key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-6">
                {contents}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
