import { useEffect, useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { apiFetch, apiUpload } from '../services/api'

type CompanyStatus = {
  companyName: string
  website: string
  industry: string
  companySize: string | null
  headquarters: string
  country: string
  recruitmentEmail: string
  status: string
  verificationDocumentFileName: string | null
}

export default function CompanyVerification() {
  const { signOut } = useAuth()
  const [company, setCompany] = useState<CompanyStatus | null>(null)
  const [details, setDetails] = useState({
    companyName: '',
    website: '',
    industry: '',
    companySize: '',
    headquarters: '',
    country: '',
    recruitmentEmail: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [saved, setSaved] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    apiFetch<CompanyStatus>('/api/companies/me')
      .then((profile) => {
        setCompany(profile)
        setDetails({
          companyName: profile.companyName,
          website: profile.website,
          industry: profile.industry,
          companySize: profile.companySize ?? '',
          headquarters: profile.headquarters,
          country: profile.country,
          recruitmentEmail: profile.recruitmentEmail,
        })
      })
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Company profile could not be loaded.'))
  }, [])

  const updateCompany = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setSaved('')
    setError('')
    try {
      const updated = await apiFetch<CompanyStatus>('/api/companies/me', {
        method: 'PUT',
        body: JSON.stringify({
          ...details,
          companySize: details.companySize || null,
        }),
      })
      setCompany(updated)
      setSaved('Company details saved and submitted for administrator review.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Company details could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!file) return
    setSaving(true)
    setSaved('')
    setError('')
    try {
      const uploaded = await apiUpload<CompanyStatus>(
        '/api/companies/me/verification-document',
        file,
      )
      setCompany(uploaded)
      setSaved(`Document uploaded for ${uploaded.companyName}. The company remains pending until reviewed by an administrator.`)
      setFile(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Document upload failed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-2xl rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="text-2xl font-bold text-slate-800">Company verification</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your HR account can only upload a private PDF for its associated company while verification is pending.
        </p>
        {company && (
          <form onSubmit={updateCompany} className="mt-6 space-y-4 border-b border-slate-200 pb-6">
            <h2 className="font-semibold text-slate-800">{company.companyName} - {company.status}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ['companyName', 'Company name', 'text'],
                ['website', 'Website', 'url'],
                ['industry', 'Industry', 'text'],
                ['companySize', 'Company size', 'text'],
                ['headquarters', 'Headquarters', 'text'],
                ['country', 'Country', 'text'],
                ['recruitmentEmail', 'Recruitment email', 'email'],
              ] as const).map(([key, label, type]) => (
                <label key={key} className="block text-sm font-medium text-slate-700">
                  {label}
                  <input
                    type={type}
                    required={key !== 'companySize'}
                    value={details[key]}
                    onChange={(event) => setDetails((current) => ({ ...current, [key]: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>
              ))}
            </div>
            <button disabled={saving} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 disabled:opacity-60">
              Save company details
            </button>
          </form>
        )}
        {!company && !error && <p className="mt-5 text-sm text-slate-600">Loading company profile...</p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Verification document (PDF, max 10 MB)
            <input
              type="file"
              accept="application/pdf,.pdf"
              required
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="mt-2 block w-full rounded-lg border border-slate-300 p-2"
            />
          </label>
          {saved && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{saved}</p>}
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={!file || saving} className="w-full rounded-lg bg-blue-950 px-4 py-3 font-semibold text-white disabled:opacity-60">
            {saving ? 'Uploading...' : 'Upload verification document'}
          </button>
        </form>
        <button type="button" onClick={() => void signOut()} className="mt-5 text-sm font-semibold text-blue-700 hover:underline">
          Sign out
        </button>
      </section>
    </main>
  )
}
