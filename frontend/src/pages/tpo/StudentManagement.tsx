
import { useState } from 'react'

type Student = {
  id: number
  name: string
  email: string
  department: string
  year: string
  phone: string
  status: string
}

// Lists, searches, adds, and displays details for managed students.
function StudentManagement() {
  const [students, setStudents] = useState<Student[]>([
    {
      id: 1,
      name: 'Arun Kumar',
      email: 'arun@example.com',
      department: 'Computer Science',
      year: '2026',
      phone: '9876543210',
      status: 'Active',
    },
    {
      id: 2,
      name: 'Sneha Reddy',
      email: 'sneha@example.com',
      department: 'Information Technology',
      year: '2026',
      phone: '9876543211',
      status: 'Active',
    },
    {
      id: 3,
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      department: 'Electronics',
      year: '2025',
      phone: '9876543212',
      status: 'Inactive',
    },
  ])

  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [message, setMessage] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)

  const [form, setForm] = useState({
    name: '',
    email: '',
    department: '',
    year: '',
    phone: '',
  })

  // Adds the entered student, then resets and closes the creation form.
  function handleAddStudent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const newStudent: Student = {
      id: Date.now(),
      ...form,
      status: 'Active',
    }

    setStudents((current) => [...current, newStudent])
    setForm({
      name: '',
      email: '',
      department: '',
      year: '',
      phone: '',
    })
    setShowForm(false)
    setMessage('Student added successfully!')
  }

  // Removes the selected student and clears the detail panel.
  function handleDeleteStudent(id: number) {
    setStudents((current) => current.filter((student) => student.id !== id))
    setMessage('Student removed successfully!')
    setSelectedStudent(null)
  }

  const filteredStudents = students.filter((student) =>
    `${student.name} ${student.email} ${student.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Student Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            View and manage registered college students.
          </p>
        </div>

        <button
          onClick={() => {
            setShowForm(!showForm)
            setMessage('')
          }}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : '+ Add Student'}
        </button>
      </div>

      {message && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleAddStudent}
          className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 md:grid-cols-2"
        >
          <h3 className="text-lg font-semibold text-slate-800 md:col-span-2">
            Add New Student
          </h3>

          <input
            required
            placeholder="Student name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <input
            required
            type="email"
            placeholder="Email address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <input
            required
            placeholder="Department"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <input
            required
            placeholder="Graduation year"
            value={form.year}
            onChange={(e) => setForm({ ...form, year: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <input
            required
            type="tel"
            placeholder="Phone number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 md:col-span-2"
          >
            Save Student
          </button>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-slate-700">
          Total Students: {students.length}
        </p>

        <input
          type="search"
          placeholder="Search by name, email or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-4 py-2"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Department</th>
              <th className="p-4">Year</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredStudents.map((student) => (
              <tr key={student.id} className="border-t border-slate-100">
                <td className="p-4 font-medium text-slate-800">
                  {student.name}
                </td>
                <td className="p-4 text-slate-600">{student.email}</td>
                <td className="p-4 text-slate-600">{student.department}</td>
                <td className="p-4 text-slate-600">{student.year}</td>
                <td className="p-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      student.status === 'Active'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {student.status}
                  </span>
                </td>
                <td className="space-x-3 whitespace-nowrap p-4">
                  <button
                    onClick={() => setSelectedStudent(student)}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    View
                  </button>
                  <button
                    onClick={() => handleDeleteStudent(student.id)}
                    className="font-medium text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}

            {filteredStudents.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-500">
                  No students found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedStudent && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800">Student Details</h3>
            <button
              onClick={() => setSelectedStudent(null)}
              className="text-sm text-slate-600 hover:underline"
            >
              Close
            </button>
          </div>

          <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
            <p><strong>Name:</strong> {selectedStudent.name}</p>
            <p><strong>Email:</strong> {selectedStudent.email}</p>
            <p><strong>Department:</strong> {selectedStudent.department}</p>
            <p><strong>Graduation Year:</strong> {selectedStudent.year}</p>
            <p><strong>Phone:</strong> {selectedStudent.phone}</p>
            <p><strong>Status:</strong> {selectedStudent.status}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default StudentManagement
