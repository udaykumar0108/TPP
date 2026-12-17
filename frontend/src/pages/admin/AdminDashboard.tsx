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
      <header className="rounded-3xl bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-800 p-6 text-white shadow-lg shadow-blue-950/10 sm:p-8">
        <p className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-100">
          Secure workspace
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Platform administration</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100 sm:text-base">
          Review organizations, monitor platform activity, and manage settings from one place.
        </p>
      </header>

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
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
      <section aria-labelledby="admin-actions-heading">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Administration</p>
        <h2 id="admin-actions-heading" className="mt-1 text-lg font-bold text-slate-900">Quick actions</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[
            { title: 'Review colleges', detail: 'Verify college registrations', icon: '🏫', to: '/admin/colleges' },
            { title: 'Review companies', detail: 'Verify company accounts', icon: '🏢', to: '/admin/companies' },
            { title: 'Review providers', detail: 'Verify opportunity providers & training partners', icon: '🤝', to: '/admin/providers' },
            { title: 'Platform settings', detail: 'Configure platform preferences', icon: '⚙️', to: '/admin/settings' },
          ].map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg text-blue-800 transition group-hover:bg-blue-100">
                {action.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">{action.title}</span>
                <span className="mt-1 block text-sm text-slate-500">{action.detail}</span>
              </span>
              <span aria-hidden="true" className="text-lg text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-700">→</span>
            </Link>
          ))}
        </div>
      </section>
    </section>
  )
}
