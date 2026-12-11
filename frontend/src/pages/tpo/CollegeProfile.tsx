import { useEffect, useState } from 'react'
import { apiFetch, apiFetchBlob, apiUpload } from '../../services/api'

type College = {
  id: number
  collegeName: string
  collegeCode?: string | null
  institutionEmail?: string | null
  website?: string | null
  collegeType: string | null
  university?: string | null
  address: string | null
  city: string | null
  state: string | null
  departments?: string | null
  graduationYears?: string | null
  placementContact?: string | null
  placementEmail?: string | null
  placementPhone?: string | null
  organizationVerificationStatus: 'Pending' | 'Verified' | 'Rejected'
  identityReviewRequired: boolean
  logoFileName: string | null
  verificationDocumentFileName: string | null
}

function CollegeProfile() {
  const [college, setCollege] = useState<College | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [logoRevision, setLogoRevision] = useState(0)
  const [uploading, setUploading] = useState<'logo' | 'document' | null>(null)

  useEffect(() => {
    void loadCollege(false)
  }, [])

  useEffect(() => {
    let active = true
    let objectUrl = ''
    if (!college?.logoFileName) {
      return
    }
    apiFetchBlob('/api/colleges/me/logo')
      .then((blob) => {
        if (active) {
          objectUrl = URL.createObjectURL(blob)
          setLogoUrl(objectUrl)
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to load college logo')
        }
      })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [college?.logoFileName, logoRevision])

  async function loadCollege(showLoading = true) {
    if (showLoading) setLoading(true)
    setError('')
    setLoadError('')
    try {
      setCollege(await apiFetch<College>('/api/colleges/me'))
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to load college'
      setError(message)
      setLoadError(message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')
    setSaving(true)
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      const saved = college
        ? await apiFetch<College>(`/api/colleges/${college.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        : await apiFetch<College>('/api/colleges', { method: 'POST', body: JSON.stringify(payload) })
      setCollege(saved)
      setLoadError('')
      setMessage('College profile saved successfully.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save college')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    kind: 'logo' | 'document',
  ) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const maxSize = kind === 'logo' ? 2 * 1024 * 1024 : 10 * 1024 * 1024
    const allowed = kind === 'logo'
      ? ['image/png', 'image/jpeg', 'image/webp']
      : ['application/pdf']
    if (!allowed.includes(file.type) || file.size > maxSize) {
      setError(kind === 'logo'
        ? 'Choose a PNG, JPEG, or WebP logo up to 2 MB.'
        : 'Choose a PDF document up to 10 MB.')
      return
    }
    setError('')
    setMessage('')
    setUploading(kind)
    try {
      const path = kind === 'logo'
        ? '/api/colleges/me/logo'
        : '/api/colleges/me/verification-document'
      setCollege(await apiUpload<College>(path, file))
      if (kind === 'logo') setLogoRevision((revision) => revision + 1)
      setMessage(kind === 'logo' ? 'College logo uploaded.' : 'Verification document uploaded securely.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to upload file')
    } finally {
      setUploading(null)
    }
  }

  async function downloadVerificationDocument() {
    setError('')
    try {
      const blob = await apiFetchBlob('/api/colleges/me/verification-document')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = college?.verificationDocumentFileName ?? 'verification.pdf'
      link.click()
      URL.revokeObjectURL(url)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to download document')
    }
  }

  const inputClass = 'w-full border border-slate-300 rounded-lg p-3 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500'

  if (loading) return <p className="text-slate-500">Loading college profile...</p>

  return (
    <div className="max-w-5xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">College Profile</h2>
        <p className="text-slate-500 mt-1">Manage your college information and placement details.</p>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {message && <p className="mb-4 rounded-lg bg-green-50 p-3 text-green-700">{message}</p>}
      {loadError && !college ? (
        <button type="button" onClick={() => void loadCollege()} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">
          Retry loading college profile
        </button>
      ) : <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        {college && (
          <section className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-800">Organization verification</p>
                <p className="mt-1 text-sm text-slate-600">
                  Status: <span className="font-medium">{college.organizationVerificationStatus}</span>
                  {college.identityReviewRequired && ' · Identity changes require review'}
                </p>
              </div>
              {college.verificationDocumentFileName && (
                <button type="button" onClick={() => void downloadVerificationDocument()} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                  Download verification document
                </button>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {logoUrl && college?.logoFileName && <img src={logoUrl} alt="College logo" className="h-16 w-16 rounded-lg border bg-white object-contain p-1" />}
              <label className="text-sm font-medium text-slate-700">
                Upload or replace college logo (PNG, JPEG or WebP; max 2 MB)
                <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading !== null} onChange={(event) => void handleUpload(event, 'logo')} className="mt-2 block w-full text-sm" />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Upload or replace verification document (PDF; max 10 MB)
                <input type="file" accept="application/pdf,.pdf" disabled={uploading !== null} onChange={(event) => void handleUpload(event, 'document')} className="mt-2 block w-full text-sm" />
              </label>
              {uploading && <span className="text-sm text-slate-500">Uploading {uploading}...</span>}
            </div>
          </section>
        )}
        <section>
          <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label>College Name *<input name="collegeName" required defaultValue={college?.collegeName ?? ''} placeholder="Enter college name" className={inputClass} /></label>
            <label>College Code<input name="collegeCode" maxLength={50} defaultValue={college?.collegeCode ?? ''} placeholder="Optional college code" className={inputClass} /></label>
            <label>Institution Email<input name="institutionEmail" type="email" maxLength={254} defaultValue={college?.institutionEmail ?? ''} placeholder="office@college.edu" className={inputClass} /></label>
            <label>College Website<input name="website" type="url" defaultValue={college?.website ?? ''} placeholder="https://example.com" className={inputClass} /></label>
            <label>College Type *
              <select name="collegeType" required defaultValue={college?.collegeType ?? ''} className={inputClass}>
                <option value="">Select type</option>
                <option value="Government">Government</option>
                <option value="Private">Private</option>
                <option value="Autonomous">Autonomous</option>
                <option value="Deemed">Deemed University</option>
                <option value="Engineering">Engineering</option>
              </select>
            </label>
            <label>Affiliated University *<input name="university" required defaultValue={college?.university ?? ''} placeholder="Enter university name" className={inputClass} /></label>
          </div>
        </section>

        <hr />
        <section>
          <h3 className="text-lg font-semibold mb-4">Address Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="md:col-span-2">College Address *<textarea name="address" required defaultValue={college?.address ?? ''} rows={3} placeholder="Enter complete address" className={inputClass} /></label>
            <label>City *<input name="city" required defaultValue={college?.city ?? ''} placeholder="Enter city" className={inputClass} /></label>
            <label>State *<input name="state" required defaultValue={college?.state ?? ''} placeholder="Enter state" className={inputClass} /></label>
          </div>
        </section>

        <hr />
        <section>
          <h3 className="text-lg font-semibold mb-4">Placement Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label>Departments *<input name="departments" required defaultValue={college?.departments ?? ''} placeholder="CSE, ECE, EEE" className={inputClass} /></label>
            <label>Graduation Years *<input name="graduationYears" required defaultValue={college?.graduationYears ?? ''} placeholder="2026, 2027" className={inputClass} /></label>
            <label>Placement Office Contact *<input name="placementContact" required defaultValue={college?.placementContact ?? ''} placeholder="Enter contact person" className={inputClass} /></label>
            <label>Placement Contact Email *<input name="placementEmail" type="email" required defaultValue={college?.placementEmail ?? ''} placeholder="placement@college.edu" className={inputClass} /></label>
            <label>Placement Contact Phone *<input name="placementPhone" type="tel" required defaultValue={college?.placementPhone ?? ''} placeholder="Enter phone number" className={inputClass} /></label>
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? 'Saving...' : 'Save College Profile'}
          </button>
        </div>
      </form>}
    </div>
  )
}

export default CollegeProfile
