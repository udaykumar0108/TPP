import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../services/api'

export default function HRRegistration() {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    designation: '',
    companyName: '',
    website: '',
    industry: '',
    companySize: '',
    headquarters: '',
    country: '',
    recruitmentEmail: '',
  })

  const update = (field: keyof typeof values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          password: values.password,
          designation: values.designation,
          role: 'HR',
          company: {
            companyName: values.companyName,
            website: values.website,
            industry: values.industry,
            companySize: values.companySize || null,
            headquarters: values.headquarters,
            country: values.country,
            recruitmentEmail: values.recruitmentEmail,
          },
        }),
      })
      navigate('/login', {
        state: { registered: true, pendingVerification: true },
      })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Registration failed.')
    } finally {
      setSaving(false)
    }
  }

  const input = (
    key: keyof typeof values,
    label: string,
    type = 'text',
    required = true,
  ) => (
    <label key={key} className="block text-sm font-medium text-slate-700">
      {label}
      <input
        type={type}
        required={required}
        value={values[key]}
        onChange={(event) => update(key, event.target.value)}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
      />
    </label>
  )

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <section className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <h1 className="text-2xl font-bold text-slate-800">HR and company registration</h1>
        <p className="mt-2 text-sm text-slate-600">Company access is available after administrator verification.</p>
        <form onSubmit={submit} className="mt-6 space-y-6">
          <div>
            <h2 className="mb-3 font-semibold text-slate-800">Account details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {input('fullName', 'Full name')}
              {input('email', 'Account email', 'email')}
              {input('phone', 'Phone number', 'tel')}
              {input('designation', 'Job title')}
              {input('password', 'Password', 'password')}
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-semibold text-slate-800">Company details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {input('companyName', 'Company name')}
              {input('website', 'Company website', 'url')}
              {input('industry', 'Industry')}
              {input('companySize', 'Company size', 'text', false)}
              {input('headquarters', 'Headquarters')}
              {input('country', 'Country')}
              {input('recruitmentEmail', 'Recruitment email', 'email')}
            </div>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={saving} className="w-full rounded-lg bg-blue-950 px-4 py-3 font-semibold text-white disabled:opacity-60">
            {saving ? 'Submitting...' : 'Create HR account'}
          </button>
        </form>
        <p className="mt-5 text-sm text-slate-600">
          Already registered? <Link to="/login" className="font-semibold text-blue-700 hover:underline">Sign in</Link>
        </p>
      </section>
    </main>
  )
}
