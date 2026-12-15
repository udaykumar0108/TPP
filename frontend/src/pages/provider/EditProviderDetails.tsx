import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  fetchMyProvider,
  OPPORTUNITY_CATEGORIES,
  PROVIDER_TYPES,
  updateMyProvider,
  type ProviderDetail,
} from '../../services/providersApi'

export default function EditProviderDetails() {
  const navigate = useNavigate()
  const [provider, setProvider] = useState<ProviderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [organizationName, setOrganizationName] = useState('')
  const [phone, setPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [providerType, setProviderType] = useState(PROVIDER_TYPES[0])
  const [categories, setCategories] = useState<string[]>([])
  const [customCategory, setCustomCategory] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [country, setCountry] = useState('')
  const [description, setDescription] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const data = await fetchMyProvider()
        if (!active) return
        setProvider(data)
        setOrganizationName(data.organizationName)
        setPhone(data.phone)
        setWebsite(data.website ?? '')
        setProviderType(data.providerType)
        setCategories(data.categories)
        setAddress(data.address)
        setCity(data.city ?? '')
        setStateName(data.state ?? '')
        setCountry(data.country ?? '')
        setDescription(data.description ?? '')
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load provider details.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  function toggleCategory(category: string) {
    setCategories((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category],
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

  async function submitUpdate(resubmit: boolean) {
    if (!provider) return
    setError('')
    setSuccess('')

    const isApproved = provider.status === 'APPROVED'
    if (!isApproved && categories.length === 0) {
      setError('Select at least one permitted opportunity category.')
      return
    }

    setSaving(true)
    try {
      const updated = await updateMyProvider({
        ...(isApproved
          ? {}
          : {
              organizationName,
              providerType,
              categories,
            }),
        phone,
        website: website.trim() || null,
        address,
        city: city.trim() || null,
        state: stateName.trim() || null,
        country: country.trim() || null,
        description: description.trim() || null,
        resubmit,
      })
      setProvider(updated)
      setSuccess(
        resubmit
          ? 'Profile updated and resubmitted for administrator verification.'
          : 'Provider details updated successfully.',
      )
      if (resubmit) {
        navigate('/provider/verification')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update provider details.')
    } finally {
      setSaving(false)
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submitUpdate(false)
  }

  const locked =
    provider !== null && !['PENDING', 'NEEDS_CORRECTION', 'APPROVED'].includes(provider.status)
  const isApproved = provider?.status === 'APPROVED'

  return (
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Edit Provider Details</h1>
            <p className="text-sm text-slate-600">
              Update permitted organization details, contact channels, and address information.
            </p>
          </div>
          <Link
            to="/provider/profile"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Profile
          </Link>
        </header>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {success}
          </div>
        )}

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading organization details...
          </div>
        )}

        {!loading && provider && locked && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900">
            Profile editing is locked while your organization status is{' '}
            <span className="font-semibold">{provider.status}</span>. Visit{' '}
            <Link to="/provider/verification" className="font-semibold underline">
              Verification Status
            </Link>{' '}
            to review administrator notes.
          </div>
        )}

        {!loading && provider && !locked && (
          <form
            onSubmit={handleFormSubmit}
            className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            {provider.status === 'NEEDS_CORRECTION' && provider.latestReviewNotes && (
              <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
                <p className="font-semibold">Requested Corrections:</p>
                <p className="mt-1">{provider.latestReviewNotes}</p>
              </div>
            )}

            {isApproved && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900">
                Organization Name, Provider Type, and Permitted Categories are locked once approved. You can still update contact details, website, address, and description.
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-org-name" className="block text-sm font-medium text-slate-700">
                  Organization Name
                </label>
                <input
                  id="edit-org-name"
                  type="text"
                  required
                  disabled={isApproved}
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="edit-provider-type" className="block text-sm font-medium text-slate-700">
                  Provider Type
                </label>
                <select
                  id="edit-provider-type"
                  disabled={isApproved}
                  value={providerType}
                  onChange={(e) => setProviderType(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {PROVIDER_TYPES.map((typeOption) => (
                    <option key={typeOption} value={typeOption}>
                      {typeOption}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="edit-phone" className="block text-sm font-medium text-slate-700">
                  Phone Number *
                </label>
                <input
                  id="edit-phone"
                  type="tel"
                  required
                  minLength={7}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="edit-website" className="block text-sm font-medium text-slate-700">
                  Website
                </label>
                <input
                  id="edit-website"
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.org"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-700">
                Permitted Opportunity Categories
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {OPPORTUNITY_CATEGORIES.map((category) => {
                  const selected = categories.includes(category)
                  return (
                    <button
                      key={category}
                      type="button"
                      disabled={isApproved}
                      onClick={() => toggleCategory(category)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                        selected
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      {selected ? '✓ ' : ''}
                      {category}
                    </button>
                  )
                })}
              </div>
              {!isApproved && (
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Add custom category..."
                    className="w-60 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={addCustomCategory}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Add Category
                  </button>
                </div>
              )}
              <p className="mt-2 text-xs text-slate-500">
                Active categories: {categories.join(', ') || 'None'}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-3">
                <label htmlFor="edit-address" className="block text-sm font-medium text-slate-700">
                  Address *
                </label>
                <input
                  id="edit-address"
                  type="text"
                  required
                  minLength={5}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="edit-city" className="block text-sm font-medium text-slate-700">
                  City
                </label>
                <input
                  id="edit-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="edit-state" className="block text-sm font-medium text-slate-700">
                  State
                </label>
                <input
                  id="edit-state"
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="edit-country" className="block text-sm font-medium text-slate-700">
                  Country
                </label>
                <input
                  id="edit-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="edit-description" className="block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="edit-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              {provider.status === 'NEEDS_CORRECTION' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void submitUpdate(true)}
                  className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  Save &amp; Resubmit for Verification
                </button>
              )}
            </div>
          </form>
        )}
      </div>
  )
}
