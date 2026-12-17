import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import type { AuthToken } from '../../auth/types'
import { useAuth } from '../../auth/useAuth'
import { apiFetch } from '../../services/api'
import {
  OPPORTUNITY_CATEGORIES,
  PROVIDER_TYPES,
  registerProviderAccount,
  uploadMyVerificationDocument,
} from '../../services/providersApi'

export default function ProviderRegistration() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { setSession } = useAuth()

  const [fullName, setFullName] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [website, setWebsite] = useState('')
  const [providerType, setProviderType] = useState(PROVIDER_TYPES[0])
  const [categories, setCategories] = useState<string[]>(['Workshop', 'Certification'])
  const [customCategory, setCustomCategory] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [country, setCountry] = useState('India')
  const [description, setDescription] = useState('')
  const [documentFile, setDocumentFile] = useState<File | null>(null)

  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function toggleCategory(cat: string) {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    )
  }

  function addCustomCategory() {
    const trimmed = customCategory.trim()
    if (!trimmed) return
    if (!categories.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setCategories((prev) => [...prev, trimmed])
    }
    setCustomCategory('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (categories.length === 0) {
      setError('Select at least one opportunity category.')
      return
    }
    if (documentFile) {
      const lower = documentFile.name.toLowerCase()
      if (!lower.endsWith('.pdf')) {
        setError('Verification document must be a PDF file.')
        return
      }
      if (documentFile.size > 10 * 1024 * 1024) {
        setError('Verification document must be 10 MB or smaller.')
        return
      }
    }

    setSubmitting(true)
    try {
      await registerProviderAccount({
        fullName,
        organizationName,
        email,
        phone,
        password,
        website: website.trim() || undefined,
        providerType,
        categories,
        address,
        city: city.trim() || undefined,
        state: stateName.trim() || undefined,
        country: country.trim() || undefined,
        description: description.trim() || undefined,
      })

      const tokenSession = await apiFetch<AuthToken>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })

      if (documentFile) {
        await uploadMyVerificationDocument(documentFile, tokenSession.accessToken)
      }

      login(tokenSession)
      setSession(tokenSession)
      navigate('/provider/verification', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register provider.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-4xl rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <header className="mb-6 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                Training Partner &amp; Opportunity Provider Onboarding
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Provider Organization Registration
              </h1>
            </div>
            <Link
              to="/register"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back to Role Selection
            </Link>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Register your training partner or opportunity provider account. Verified organizations can publish opportunities within approved categories.
          </p>
        </header>

        {error && (
          <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="org-name" className="block text-sm font-medium text-slate-700">
                Organization Name *
              </label>
              <input
                id="org-name"
                type="text"
                required
                minLength={2}
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Acme Skills Academy"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="provider-type" className="block text-sm font-medium text-slate-700">
                Provider Type *
              </label>
              <select
                id="provider-type"
                value={providerType}
                onChange={(e) => setProviderType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                {PROVIDER_TYPES.map((typeOption) => (
                  <option key={typeOption} value={typeOption}>
                    {typeOption}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700">
                Coordinator / Contact Name *
              </label>
              <input
                id="contact-name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Priya Sharma"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="provider-email" className="block text-sm font-medium text-slate-700">
                Official Organization Email *
              </label>
              <input
                id="provider-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="partnerships@acmeskills.org"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="provider-phone" className="block text-sm font-medium text-slate-700">
                Phone Number *
              </label>
              <input
                id="provider-phone"
                type="tel"
                required
                minLength={7}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="provider-password" className="block text-sm font-medium text-slate-700">
                Account Password *
              </label>
              <input
                id="provider-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="provider-website" className="block text-sm font-medium text-slate-700">
                Website (Optional)
              </label>
              <input
                id="provider-website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://acmeskills.org"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-slate-700">
              Permitted Opportunity Categories *
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {OPPORTUNITY_CATEGORIES.map((category) => {
                const selected = categories.includes(category)
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleCategory(category)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {selected ? '✓ ' : ''}
                    {category}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Add another category..."
                className="w-64 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={addCustomCategory}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Add Category
              </button>
            </div>
            {categories.length > 0 && (
              <p className="mt-2 text-xs text-slate-500">
                Selected: {categories.join(', ')}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label htmlFor="provider-address" className="block text-sm font-medium text-slate-700">
                Registered Address *
              </label>
              <input
                id="provider-address"
                type="text"
                required
                minLength={5}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Plot 42, Tech Corridor, Madhapur"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="provider-city" className="block text-sm font-medium text-slate-700">
                City
              </label>
              <input
                id="provider-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Hyderabad"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="provider-state" className="block text-sm font-medium text-slate-700">
                State
              </label>
              <input
                id="provider-state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Telangana"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="provider-country" className="block text-sm font-medium text-slate-700">
                Country
              </label>
              <input
                id="provider-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="provider-description" className="block text-sm font-medium text-slate-700">
              Organization Overview
            </label>
            <textarea
              id="provider-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize your training programs, accreditation, or industry workshops."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="provider-pdf" className="block text-sm font-medium text-slate-700">
              Verification Document (PDF, max 10 MB)
            </label>
            <input
              id="provider-pdf"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setDocumentFile(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
            <p className="mt-1 text-xs text-slate-500">
              Upload registration certificate or authorization letter (can also be uploaded later from Verification Status).
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <p className="text-sm text-slate-600">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-blue-700 hover:underline">
                Sign in
              </Link>
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? 'Submitting Registration...' : 'Register Provider Organization'}
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}
