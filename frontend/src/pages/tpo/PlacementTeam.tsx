
import { useEffect, useState } from 'react'
import { apiFetch } from '../../services/api'

type TeamMember = {
  id: number
  name: string
  email: string
  phone: string
  role: string
}

// Lists, searches, and manages placement team members.
function PlacementTeam() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [removingMemberId, setRemovingMemberId] = useState<number | null>(null)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null)
  const [message, setMessage] = useState('')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: '',
  })

  useEffect(() => {
    void loadMembers(false)
  }, [])

  async function loadMembers(showLoading = true) {
    if (showLoading) {
      setLoading(true)
      setError('')
    }
    try {
      setMembers(await apiFetch<TeamMember[]>('/api/placement-team'))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load team')
    } finally {
      setLoading(false)
    }
  }

  function startAdding() {
    setForm({ name: '', email: '', phone: '', role: '' })
    setEditingMemberId(null)
    setShowForm(true)
    setMessage('')
  }

  function startEditing(member: TeamMember) {
    setForm({
      name: member.name,
      email: member.email,
      phone: member.phone,
      role: member.role,
    })
    setEditingMemberId(member.id)
    setShowForm(true)
    setMessage('')
  }

  function cancelForm() {
    setShowForm(false)
    setEditingMemberId(null)
    setForm({ name: '', email: '', phone: '', role: '' })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)
    const wasEditing = editingMemberId !== null
    try {
      const saved = await apiFetch<TeamMember>(
        editingMemberId === null ? '/api/placement-team' : `/api/placement-team/${editingMemberId}`,
        {
          method: editingMemberId === null ? 'POST' : 'PUT',
          body: JSON.stringify(form),
        },
      )
      setMembers((previous) => (
        editingMemberId === null
          ? [...previous, saved].sort((first, second) => first.name.localeCompare(second.name))
          : previous.map((member) => member.id === saved.id ? saved : member)
            .sort((first, second) => first.name.localeCompare(second.name))
      ))
      cancelForm()
      setMessage(wasEditing ? 'Team member updated successfully.' : 'Team member added successfully.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to add team member')
    } finally {
      setSaving(false)
    }
  }

  async function handleRemoveMember(id: number) {
    if (!window.confirm('Remove this placement team member?')) return
    setError('')
    setMessage('')
    setRemovingMemberId(id)
    try {
      await apiFetch(`/api/placement-team/${id}`, { method: 'DELETE' })
      setMembers((previous) => previous.filter((member) => member.id !== id))
      setMessage('Team member removed successfully!')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to remove team member')
    } finally {
      setRemovingMemberId(null)
    }
  }

  const filteredMembers = members.filter((member) =>
    `${member.name} ${member.email} ${member.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const inputClass =
    'w-full border border-slate-300 rounded-lg p-3 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500'

  return (
    <div className="max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Placement Team Management
          </h2>
          <p className="text-slate-500 mt-1">
            Manage your college placement team members.
          </p>
        </div>

        <button
          type="button"
          onClick={() => showForm ? cancelForm() : startAdding()}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg"
        >
          + Add Team Member
        </button>
      </div>

      {message && (
        <p className="bg-green-50 text-green-700 p-3 rounded-lg mb-4">
          {message}
        </p>
      )}
      {error && <p className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</p>}
      {loading && <p className="text-slate-500 mb-4">Loading placement team...</p>}
      {!loading && error && <button type="button" onClick={() => void loadMembers()} className="mb-4 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">Retry loading placement team</button>}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 mb-6 space-y-4"
        >
          <h3 className="text-lg font-semibold">{editingMemberId === null ? 'Add New Member' : 'Edit Team Member'}</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label>
              Full Name *
              <input
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                className={inputClass}
                placeholder="Enter full name"
              />
            </label>

            <label>
              Email *
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                className={inputClass}
                placeholder="Enter email"
              />
            </label>

            <label>
              Phone *
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
                className={inputClass}
                placeholder="Enter phone number"
              />
            </label>

            <label>
              Role *
              <select
                required
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value })
                }
                className={inputClass}
              >
                <option value="">Select role</option>
                <option value="Placement Officer">Placement Officer</option>
                <option value="Coordinator">Coordinator</option>
                <option value="Faculty">Faculty</option>
                <option value="Assistant">Assistant</option>
              </select>
            </label>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 text-white px-5 py-2 rounded-lg disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingMemberId === null ? 'Save Member' : 'Save Changes'}
            </button>

            <button
              type="button"
              onClick={cancelForm}
              className="border border-slate-300 px-5 py-2 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <input
          type="search"
          aria-label="Search placement team"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email or role..."
          className={inputClass + ' mb-5'}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Role</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {!loading && filteredMembers.map((member) => (
                <tr key={member.id} className="border-b">
                  <td className="p-3 font-medium">{member.name}</td>
                  <td className="p-3">{member.email}</td>
                  <td className="p-3">{member.phone}</td>
                  <td className="p-3">{member.role}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => startEditing(member)}
                      className="mr-3 text-blue-600 hover:text-blue-800"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={removingMemberId === member.id}
                      onClick={() => void handleRemoveMember(member.id)}
                      className="text-red-600 hover:text-red-800 disabled:opacity-50"
                    >
                      {removingMemberId === member.id ? 'Removing...' : 'Remove'}
                    </button>
                  </td>
                </tr>
              ))}

              {!loading && filteredMembers.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    {members.length === 0 ? 'No placement team members have been added yet.' : 'No team members match your search.'}
                  </td>
                </tr>
              )}
              {loading && <tr><td colSpan={5} className="p-6 text-center text-slate-500">Loading placement team...</td></tr>}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-slate-500 mt-4">
          Total team members: {members.length}
        </p>
      </div>
    </div>
  )
}

export default PlacementTeam
