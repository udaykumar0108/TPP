import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../../services/api'

type ApprovedCollege = {
  id: number
  college_name: string
  college_code: string | null
  university_name: string | null
  city: string | null
  state: string | null
}

function StudentRegistration() {
  const navigate = useNavigate()
  const [colleges, setColleges] = useState<ApprovedCollege[]>([])
  const [loadingColleges, setLoadingColleges] = useState(true)
  const [collegeError, setCollegeError] = useState('')
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    collegeId: '',
    rollNumber: '',
    degree: '',
    branch: '',
    graduationYear: '',
  })
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiFetch<ApprovedCollege[]>('/api/v1/colleges/approved')
      .then((items) => {
        if (active) setColleges(items)
      })
      .catch((caught) => {
        if (active) setCollegeError(caught instanceof Error ? caught.message : 'Could not load approved colleges')
      })
      .finally(() => {
        if (active) setLoadingColleges(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    try {
      await apiFetch('/api/v1/auth/register/student', {
        method: 'POST',
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          password: form.password,
          collegeId: Number(form.collegeId),
          rollNumber: form.rollNumber || null,
          degree: form.degree,
          branch: form.branch,
          graduationYear: Number(form.graduationYear),
        }),
      })
      navigate('/login', { state: { registered: true } })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Registration failed')
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-10">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8 shadow-xl">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Student Registration</h2>
          <p className="mt-2 text-sm text-slate-500">Use your college roster details and academic information.</p>
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {collegeError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{collegeError}</p>}
        <input aria-label="Full name" autoComplete="name" required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} placeholder="Full name" className="w-full rounded-lg border p-3" />
        <input aria-label="Email" type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email" className="w-full rounded-lg border p-3" />
          <input aria-label="Phone" type="tel" autoComplete="tel" minLength={7} maxLength={20} required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Phone" className="w-full rounded-lg border p-3" />
          <label className="block text-sm font-medium text-slate-700">
            Approved college
            <select aria-label="Approved college" required value={form.collegeId} onChange={(event) => setForm({ ...form, collegeId: event.target.value })} disabled={loadingColleges || colleges.length === 0} className="mt-1 w-full rounded-lg border p-3">
              <option value="">{loadingColleges ? 'Loading colleges...' : 'Select your college'}</option>
              {colleges.map((college) => (
                <option key={college.id} value={college.id}>
                  {[college.college_name, college.college_code, college.city, college.state].filter(Boolean).join(' — ')}
                </option>
              ))}
            </select>
          </label>
          {!loadingColleges && !collegeError && colleges.length === 0 && (
            <p role="status" className="text-sm text-slate-600">No approved colleges are available for registration yet.</p>
          )}
          <input aria-label="Student ID (optional)" value={form.rollNumber} onChange={(event) => setForm({ ...form, rollNumber: event.target.value })} placeholder="Student ID (optional)" maxLength={50} className="w-full rounded-lg border p-3" />
          <input aria-label="Degree" required value={form.degree} onChange={(event) => setForm({ ...form, degree: event.target.value })} placeholder="Degree" maxLength={150} className="w-full rounded-lg border p-3" />
          <input aria-label="Branch" required value={form.branch} onChange={(event) => setForm({ ...form, branch: event.target.value })} placeholder="Branch" maxLength={150} className="w-full rounded-lg border p-3" />
          <input aria-label="Graduation year" type="number" min={2000} max={2100} required value={form.graduationYear} onChange={(event) => setForm({ ...form, graduationYear: event.target.value })} placeholder="Graduation year" className="w-full rounded-lg border p-3" />
          <input aria-label="Password" type="password" autoComplete="new-password" minLength={8} maxLength={128} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}" title="Use 8-128 characters with uppercase and lowercase letters, a number, and a symbol." required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Password" className="w-full rounded-lg border p-3" />
          <button type="submit" disabled={loadingColleges || colleges.length === 0 || Boolean(collegeError)} className="w-full rounded-lg bg-blue-950 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">Create account</button>
        <p className="text-center text-sm text-slate-500"><Link to="/login" className="text-blue-700 hover:underline">Back to login</Link></p>
      </form>
    </main>
  )
}

export default StudentRegistration
