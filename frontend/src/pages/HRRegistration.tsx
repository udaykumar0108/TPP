import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../services/api'

const passwordHelp = 'Use 8–128 characters including uppercase and lowercase letters, a number and a special character.'
const limits = {
  fullName: [2, 150], email: [1, 254], phone: [7, 20], password: [8, 128],
  designation: [2, 150], companyName: [2, 255], website: [5, 255],
  industry: [2, 150], companySize: [0, 100], headquarters: [2, 255],
  country: [2, 100], recruitmentEmail: [1, 254],
}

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
    const phone = values.phone.replace(/[\s().-]/g, '')
    const form = event.currentTarget
    const invalid = (key: keyof typeof values, message: string) => {
      setError(message)
      form.querySelector<HTMLInputElement>(`input[name="${key}"]`)?.focus()
    }
    if (!/^\+?\d{7,20}$/.test(phone) || phone.length > 20) {
      return invalid('phone', 'Enter at least 7 digits. Only a leading + is allowed, with 20 characters maximum.')
    }
    const password = values.password
    if (!/\p{Lu}/u.test(password) || !/\p{Ll}/u.test(password) ||
        !/\p{Nd}/u.test(password) || !/[^\p{L}\p{N}]/u.test(password)) {
      return invalid('password', passwordHelp)
    }
    for (const key of Object.keys(values) as (keyof typeof values)[]) {
      if (key !== 'password' && values[key].trim().length < limits[key][0]) {
        return invalid(key, 'Please check the highlighted field. Spaces alone do not count.')
      }
    }
    setSaving(true)
    setError('')
    try {
      await apiFetch('/api/auth/register/hr', {
        method: 'POST',
        body: JSON.stringify({
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          phone,
          password: values.password,
          designation: values.designation.trim(),
          company: {
            companyName: values.companyName.trim(),
            website: values.website.trim(),
            industry: values.industry.trim(),
            companySize: values.companySize.trim() || null,
            headquarters: values.headquarters.trim(),
            country: values.country.trim(),
            recruitmentEmail: values.recruitmentEmail.trim(),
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
        name={key}
        minLength={limits[key][0]}
        maxLength={key === 'phone' ? undefined : limits[key][1]}
        aria-describedby={key === 'password' ? 'hr-password-help' : undefined}
        type={type}
        required={required}
        value={values[key]}
        onChange={(event) => update(key, event.target.value)}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
      />
      {key === 'password' && <span id="hr-password-help" className="mt-1 block text-xs text-slate-600">{passwordHelp}</span>}
    </label>
  )

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <section className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <h2 className="text-2xl font-bold text-slate-800">HR and company registration</h2>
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
