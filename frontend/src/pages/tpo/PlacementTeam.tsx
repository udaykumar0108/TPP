
import { useState } from 'react'

type TeamMember = {
  id: number
  name: string
  email: string
  phone: string
  role: string
}

// Lists, searches, and manages placement team members.
function PlacementTeam() {
  const [members, setMembers] = useState<TeamMember[]>([
    {
      id: 1,
      name: 'Rahul Kumar',
      email: 'rahul@college.edu',
      phone: '9876543210',
      role: 'Placement Officer',
    },
    {
      id: 2,
      name: 'Priya Sharma',
      email: 'priya@college.edu',
      phone: '9876543211',
      role: 'Coordinator',
    },
  ])

  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [message, setMessage] = useState('')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: '',
  })

  // Adds the entered team member, then resets and closes the creation form.
  function handleAddMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const newMember: TeamMember = {
      id: Date.now(),
      ...form,
    }

    setMembers((previous) => [...previous, newMember])
    setForm({ name: '', email: '', phone: '', role: '' })
    setShowForm(false)
    setMessage('Team member added successfully!')
  }

  // Removes the team member with the supplied ID.
  function handleRemoveMember(id: number) {
    setMembers((previous) =>
      previous.filter((member) => member.id !== id)
    )
    setMessage('Team member removed successfully!')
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
          onClick={() => {
            setShowForm(!showForm)
            setMessage('')
          }}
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

      {showForm && (
        <form
          onSubmit={handleAddMember}
          className="bg-white border border-slate-200 rounded-xl p-6 mb-6 space-y-4"
        >
          <h3 className="text-lg font-semibold">Add New Member</h3>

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
              className="bg-blue-600 text-white px-5 py-2 rounded-lg"
            >
              Save Member
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="border border-slate-300 px-5 py-2 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <input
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
                <th className="p-3">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredMembers.map((member) => (
                <tr key={member.id} className="border-b">
                  <td className="p-3 font-medium">{member.name}</td>
                  <td className="p-3">{member.email}</td>
                  <td className="p-3">{member.phone}</td>
                  <td className="p-3">{member.role}</td>
                  <td className="p-3">
                    <button
                      onClick={() => handleRemoveMember(member.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}

              {filteredMembers.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    No team members found.
                  </td>
                </tr>
              )}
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
