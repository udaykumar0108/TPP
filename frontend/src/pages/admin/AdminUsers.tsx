import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../services/api'

type AdminUser = {
  id: number
  full_name: string
  email: string
  phone: string | null
  role: string
  account_status: string
  email_verified: boolean
  is_active: boolean
  created_at: string
}

type UserListResponse = {
  total: number
  page: number
  limit: number
  total_pages: number
  users: AdminUser[]
}

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const params = new URLSearchParams({ page: String(page), limit: '25' })
    if (search) params.set('q', search)

    setLoading(true)
    setError('')
    apiFetch<UserListResponse>(`/api/admin/users?${params.toString()}`)
      .then((response) => {
        if (!Array.isArray(response.users)) {
          throw new Error('The user directory returned an invalid response.')
        }
        if (active) {
          setUsers(response.users)
          setTotal(response.total)
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Users could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [page, search])

  const searchUsers = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <p className="mt-1 text-slate-600">Browse platform accounts and their current status.</p>
        </div>
        <Link to="/admin" className="text-sm font-semibold text-blue-700 hover:underline">
          Back to dashboard
        </Link>
      </header>

      <form onSubmit={searchUsers} className="flex max-w-xl gap-2">
        <label className="sr-only" htmlFor="admin-user-search">Search users</label>
        <input
          id="admin-user-search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search by name or email"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2"
        />
        <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800">
          Search
        </button>
      </form>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {loading && <p role="status" className="rounded-lg bg-white p-5 text-slate-600">Loading users...</p>}
      {!loading && !error && users.length === 0 && (
        <p className="rounded-lg bg-white p-5 text-slate-600">No users found.</p>
      )}

      {!loading && users.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3">Role</th>
                <th scope="col" className="px-4 py-3">Account status</th>
                <th scope="col" className="px-4 py-3">Active</th>
                <th scope="col" className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="text-slate-700">
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">{user.full_name}</td>
                  <td className="whitespace-nowrap px-4 py-3">{user.email}</td>
                  <td className="whitespace-nowrap px-4 py-3">{user.role.replaceAll('_', ' ')}</td>
                  <td className="whitespace-nowrap px-4 py-3">{user.account_status.replaceAll('_', ' ')}</td>
                  <td className="whitespace-nowrap px-4 py-3">{user.is_active ? 'Yes' : 'No'}</td>
                  <td className="whitespace-nowrap px-4 py-3">{new Date(user.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && total > 25 && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-slate-600">Page {page} of {Math.ceil(total / 25)}</span>
          <button
            type="button"
            disabled={page >= Math.ceil(total / 25)}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </section>
  )
}
