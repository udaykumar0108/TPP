
import { useCallback, useEffect, useState } from 'react'
import { apiFetch, apiFetchPage } from '../../services/api'

type Student = {
  id: number
  name: string
  email: string
  department: string
  year: string
  phone: string
  status: string
}

type StudentProfile = {
  id: number
  fullName: string
  email: string
  phone: string
  dateOfBirth: string | null
  gender: string | null
  address: string | null
  college: string | null
  department: string
  graduationYear: string
  cgpa: string | null
  skills: string | null
  projects: string | null
  certifications: string | null
  internship: string | null
  backlogCount: number | null
  experienceYears: number | null
}

type StudentApplication = {
  id: number
  jobId: number
  jobTitle: string | null
  company: string | null
  status: string
  appliedAt: string
}

type StudentForm = Omit<Student, 'id'>
const emptyForm: StudentForm = { name: '', email: '', department: '', year: '', phone: '', status: 'Active' }

function buildStudentsPath(
  page: number,
  pageSize: number,
  search: string,
  departmentFilter: string,
  yearFilter: string,
  statusFilter: string,
) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    sortBy: 'name',
  })
  if (search.trim()) params.set('search', search.trim())
  if (departmentFilter) params.set('branch', departmentFilter)
  if (yearFilter) params.set('graduationYear', yearFilter)
  if (statusFilter) params.set('profileStatus', statusFilter)
  return `/api/students?${params}`
}

function StudentManagement() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const pageSize = 25
  const [showForm, setShowForm] = useState(false)
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [applications, setApplications] = useState<StudentApplication[]>([])
  const [applicationsLoading, setApplicationsLoading] = useState(false)
  const [applicationsError, setApplicationsError] = useState('')
  const [form, setForm] = useState<StudentForm>(emptyForm)

  const loadStudents = useCallback(async (requestedPage = page) => {
    setLoading(true)
    setError('')
    try {
      const result = await apiFetchPage<Student[]>(
        buildStudentsPath(requestedPage, pageSize, search, departmentFilter, yearFilter, statusFilter),
      )
      setStudents(result.items)
      setTotal(result.total)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load students')
    } finally {
      setLoading(false)
    }
  }, [departmentFilter, page, search, statusFilter, yearFilter])

  useEffect(() => {
    let active = true
    apiFetchPage<Student[]>(
      buildStudentsPath(page, pageSize, search, departmentFilter, yearFilter, statusFilter),
    )
      .then((result) => {
        if (active) {
          setStudents(result.items)
          setTotal(result.total)
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load students')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [departmentFilter, page, search, statusFilter, yearFilter])

  function resetForm() {
    setForm(emptyForm)
    setEditingStudentId(null)
    setShowForm(false)
  }

  function startAdding() {
    setForm(emptyForm)
    setEditingStudentId(null)
    setShowForm(true)
    setMessage('')
  }

  function startEditing(student: Student) {
    setForm({
      name: student.name,
      email: student.email,
      department: student.department,
      year: student.year,
      phone: student.phone,
      status: student.status,
    })
    setEditingStudentId(student.id)
    setSelectedStudent(null)
    setShowForm(true)
    setMessage('')
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)
    const creating = editingStudentId === null
    try {
      const saved = await apiFetch<Student>(
        editingStudentId === null ? '/api/students' : `/api/students/${editingStudentId}`,
        {
          method: editingStudentId === null ? 'POST' : 'PUT',
          body: JSON.stringify(form),
        },
      )
      if (creating) {
        setPage(1)
        await loadStudents(1)
      } else {
        setStudents((current) => current.map((student) => student.id === saved.id ? saved : student))
        await loadStudents()
      }
      setMessage(creating ? 'Student added successfully.' : 'Student updated successfully.')
      resetForm()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save student')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteStudent(id: number) {
    if (!window.confirm('Remove this student permanently? This also removes the matching student login account.')) return
    setError('')
    try {
      await apiFetch(`/api/students/${id}`, { method: 'DELETE' })
      setStudents((current) => current.filter((student) => student.id !== id))
      setTotal((current) => Math.max(0, current - 1))
      setMessage('Student record and matching login account removed.')
      setSelectedStudent(null)
      if (students.length === 1 && page > 1) setPage((current) => current - 1)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to remove student')
    }
  }

  async function handleStatusChange(student: Student) {
    const status = student.status === 'Active' ? 'Inactive' : 'Active'
    setError('')
    setMessage('')
    try {
      const saved = await apiFetch<Student>(`/api/students/${student.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...student, status }),
      })
      await loadStudents()
      if (selectedStudent?.id === saved.id) setSelectedStudent(saved)
      setMessage(`Student ${status === 'Active' ? 'activated' : 'deactivated'} successfully.`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update student status')
    }
  }

  async function openStudentDetails(student: Student) {
    setSelectedStudent(student)
    setStudentProfile(null)
    setProfileError('')
    setApplications([])
    setApplicationsError('')
    setProfileLoading(true)
    setApplicationsLoading(true)
    const [profileResult, applicationResult] = await Promise.allSettled([
      apiFetch<StudentProfile>(`/api/students/${student.id}/profile`),
      apiFetch<StudentApplication[]>(`/api/students/${student.id}/applications`),
    ])
    if (profileResult.status === 'fulfilled') {
      setStudentProfile(profileResult.value)
    } else {
      setProfileError(profileResult.reason instanceof Error ? profileResult.reason.message : 'Unable to load student profile')
    }
    if (applicationResult.status === 'fulfilled') {
      setApplications(applicationResult.value)
    } else {
      setApplicationsError(applicationResult.reason instanceof Error ? applicationResult.reason.message : 'Unable to load student applications')
    }
    setProfileLoading(false)
    setApplicationsLoading(false)
  }

  const departments = [...new Set(students.map((student) => student.department).filter(Boolean))].sort()
  const graduationYears = [...new Set(students.map((student) => student.year).filter(Boolean))].sort()
  const filteredStudents = students
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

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
          type="button"
          onClick={() => showForm ? resetForm() : startAdding()}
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
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}
      {loading && <p className="text-slate-500">Loading students...</p>}
      {!loading && error && (
        <button type="button" onClick={() => void loadStudents()} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
          Retry loading students
        </button>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 md:grid-cols-2"
        >
          <h3 className="text-lg font-semibold text-slate-800 md:col-span-2">
            {editingStudentId === null ? 'Add New Student' : 'Edit Student'}
          </h3>

          <input
            required
            aria-label="Student name"
            maxLength={150}
            placeholder="Student name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <input
            required
            type="email"
            aria-label="Student email"
            placeholder="Email address"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <input
            required
            maxLength={150}
            aria-label="Department"
            placeholder="Department"
            value={form.department}
            onChange={(event) => setForm({ ...form, department: event.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <input
            required
            maxLength={20}
            aria-label="Graduation year"
            placeholder="Graduation year"
            value={form.year}
            onChange={(event) => setForm({ ...form, year: event.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <input
            required
            type="tel"
            maxLength={30}
            aria-label="Phone number"
            placeholder="Phone number"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <label className="flex items-center gap-3 text-sm text-slate-700">
            Student profile status
            <select
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 md:col-span-2"
          >
            {saving ? 'Saving...' : editingStudentId === null ? 'Save Student' : 'Save Changes'}
          </button>
        </form>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <input
          type="search"
          aria-label="Search students"
          placeholder="Search name, email, department or ID..."
          value={search}
          onChange={(event) => { setLoading(true); setError(''); setSearch(event.target.value); setPage(1) }}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2"
        />
        <select aria-label="Filter by department" value={departmentFilter} onChange={(event) => { setLoading(true); setError(''); setDepartmentFilter(event.target.value); setPage(1) }} className="rounded-lg border border-slate-300 bg-white px-4 py-2">
          <option value="">All departments</option>
          {departments.map((department) => <option key={department} value={department}>{department}</option>)}
        </select>
        <select aria-label="Filter by graduation year" value={yearFilter} onChange={(event) => { setLoading(true); setError(''); setYearFilter(event.target.value); setPage(1) }} className="rounded-lg border border-slate-300 bg-white px-4 py-2">
          <option value="">All graduation years</option>
          {graduationYears.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
        <select aria-label="Filter by profile status" value={statusFilter} onChange={(event) => { setLoading(true); setError(''); setStatusFilter(event.target.value); setPage(1) }} className="rounded-lg border border-slate-300 bg-white px-4 py-2">
          <option value="">All profile statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-slate-700">
          Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} students
        </p>
        <button type="button" onClick={() => void loadStudents()} disabled={loading} className="text-sm font-medium text-blue-600 hover:underline disabled:opacity-50">
          Refresh roster
        </button>
      </div>

      {total > pageSize && (
        <div className="flex items-center justify-between">
          <button type="button" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((current) => current - 1) }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-600">Page {page} of {pageCount}</span>
          <button type="button" disabled={page >= pageCount || loading} onClick={() => { setLoading(true); setPage((current) => current + 1) }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-50">Next</button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="p-4">Student ID</th>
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
                <td className="p-4 text-slate-600">{student.id}</td>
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
                    type="button"
                    onClick={() => void openStudentDetails(student)}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditing(student)}
                    className="font-medium text-amber-700 hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(student)}
                    className="font-medium text-slate-700 hover:underline"
                  >
                    {student.status === 'Active' ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteStudent(student.id)}
                    className="font-medium text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}

            {filteredStudents.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  {loading ? 'Loading roster...' : students.length === 0 ? 'No students are registered for this college yet.' : 'No students match the current search and filters.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedStudent && (
        <div role="dialog" aria-modal="true" aria-labelledby="student-details-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <section className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="student-details-title" className="text-xl font-bold text-slate-800">Student Details</h3>
                <p className="mt-1 text-sm text-slate-500">Student ID: {selectedStudent.id}</p>
              </div>
              <button type="button" onClick={() => setSelectedStudent(null)} className="text-sm text-slate-600 hover:underline">Close</button>
            </div>
            {profileLoading && <p className="mt-5 text-slate-500">Loading student profile...</p>}
            {profileError && <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{profileError}</p>}
            {studentProfile && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[
                  ['Name', studentProfile.fullName],
                  ['Email', studentProfile.email],
                  ['Phone', studentProfile.phone],
                  ['College', studentProfile.college],
                  ['Department', studentProfile.department],
                  ['Graduation year', studentProfile.graduationYear],
                  ['Date of birth', studentProfile.dateOfBirth],
                  ['Gender', studentProfile.gender],
                  ['Address', studentProfile.address],
                  ['CGPA', studentProfile.cgpa],
                  ['Skills', studentProfile.skills],
                  ['Projects', studentProfile.projects],
                  ['Certifications', studentProfile.certifications],
                  ['Internship', studentProfile.internship],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{value || 'Not provided'}</p>
                  </div>
                ))}
              </div>
            )}
            <section className="mt-6">
              <h4 className="font-semibold text-slate-800">Job Applications and Placement Progress</h4>
              {applicationsLoading && <p className="mt-2 text-sm text-slate-500">Loading applications...</p>}
              {applicationsError && <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{applicationsError}</p>}
              {!applicationsLoading && !applicationsError && applications.length === 0 && (
                <p className="mt-2 text-sm text-slate-500">No applications have been recorded for this student.</p>
              )}
              {applications.length > 0 && (
                <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {applications.map((application) => (
                    <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                      <div>
                        <p className="font-medium text-slate-800">{application.jobTitle ?? 'Job opening'}</p>
                        <p className="text-sm text-slate-500">{application.company ?? 'Company not listed'} · Applied {new Date(application.appliedAt).toLocaleDateString()}</p>
                      </div>
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800">{application.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </section>
        </div>
      )}
    </div>
  )
}

export default StudentManagement
