import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../services/api'

type AdminStats = {
  totalUsers: number
  totalColleges: number
  pendingColleges: number
  totalCompanies: number
  pendingCompanies: number
  activeStudents: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch<AdminStats>('/api/admin/dashboard/stats')
      .then(setStats)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Dashboard could not be loaded.'))
  }, [])

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">Platform Administration</h1>
        <p className="mt-1 text-slate-600">Review organizations, monitor the platform, and manage settings.</p>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {!stats && !error && <p className="rounded-lg bg-white p-5 text-slate-600">Loading platform statistics...</p>}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ['Users', stats.totalUsers],
            ['Colleges', stats.totalColleges],
            ['Colleges awaiting review', stats.pendingColleges],
            ['Companies', stats.totalCompanies],
            ['Companies awaiting review', stats.pendingCompanies],
            ['Active students', stats.activeStudents],
          ].map(([label, count]) => (
            <article key={label} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{count}</p>
            </article>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <Link to="/admin/colleges" className="rounded-lg bg-blue-950 px-4 py-3 font-semibold text-white">Review colleges</Link>
        <Link to="/admin/companies" className="rounded-lg bg-blue-950 px-4 py-3 font-semibold text-white">Review companies</Link>
        <Link to="/admin/settings" className="rounded-lg border border-slate-300 bg-white px-4 py-3 font-semibold text-slate-700">Platform settings</Link>
      </div>
    </section>
  )
}
