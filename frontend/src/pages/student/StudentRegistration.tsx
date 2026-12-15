import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../../services/api'

function StudentRegistration() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  })
  const [error, setError] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    try {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...form, role: 'Student' }),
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
          <h1 className="text-2xl font-bold text-slate-800">Student Registration</h1>
          <p className="mt-2 text-sm text-slate-500">Use the same name, email and phone number as your college roster.</p>
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <input aria-label="Full name" autoComplete="name" required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} placeholder="Full name" className="w-full rounded-lg border p-3" />
        <input aria-label="Email" type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email" className="w-full rounded-lg border p-3" />
        <input aria-label="Phone" type="tel" autoComplete="tel" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Phone" className="w-full rounded-lg border p-3" />
        <input aria-label="Password" type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Password (at least 8 characters)" className="w-full rounded-lg border p-3" />
        <button type="submit" className="w-full rounded-lg bg-blue-950 py-3 font-semibold text-white hover:bg-blue-800">Create account</button>
        <p className="text-center text-sm text-slate-500"><Link to="/login" className="text-blue-700 hover:underline">Back to login</Link></p>
      </form>
    </main>
  )
}

export default StudentRegistration
