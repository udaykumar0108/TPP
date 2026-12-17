
import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ApiError, requestJson } from '../api/client'
import HRSidebar from './HRSidebar'
import './CompanyProfile.css'

type Company = {
  name: string
  website: string
  industry: string
  size: string
  headquarters: string
  country: string
  email: string
  contactName: string
  phone: string
  designation: string
  verificationStatus: string
  hasVerificationDocument: boolean
}

type CompanyApiResponse = {
  id: number
  company_name: string
  website: string | null
  industry: string
  company_size: string | null
  headquarters: string | null
  country: string
  hr_contact_name: string
  hr_designation: string | null
  hr_contact_email: string | null
  hr_contact_phone: string | null
  verification_status: string
  has_verification_document: boolean
  created_at: string
  updated_at: string
}

type CompanyUpdatePayload = Pick<
  CompanyApiResponse,
  | 'company_name'
  | 'website'
  | 'industry'
  | 'company_size'
  | 'headquarters'
  | 'country'
  | 'hr_contact_name'
  | 'hr_designation'
  | 'hr_contact_email'
  | 'hr_contact_phone'
>

function fromApiCompany(data: CompanyApiResponse): Company {
  return {
    name: data.company_name,
    website: data.website ?? '',
    industry: data.industry,
    size: data.company_size ?? '',
    headquarters: data.headquarters ?? '',
    country: data.country,
    contactName: data.hr_contact_name,
    designation: data.hr_designation ?? '',
    email: data.hr_contact_email ?? '',
    phone: data.hr_contact_phone ?? '',
    verificationStatus: data.verification_status,
    hasVerificationDocument: data.has_verification_document,
  }
}

function toApiCompany(company: Company): CompanyUpdatePayload {
  return {
    company_name: company.name.trim(),
    website: company.website.trim(),
    industry: company.industry.trim(),
    company_size: company.size.trim(),
    headquarters: company.headquarters.trim(),
    country: company.country.trim(),
    hr_contact_name: company.contactName.trim(),
    hr_designation: company.designation.trim(),
    hr_contact_email: company.email.trim(),
    hr_contact_phone: company.phone.trim(),
  }
}

function getCompanyErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Unable to load the company profile. Please try again.'
  }

  if (error.status === 401) {
    return 'Your sign-in session is invalid or expired. Please sign in again.'
  }

  if (error.status === 403) {
    return 'Your account does not have permission to access this company profile.'
  }

  if (error.status === 404) {
    if (error.message.toLowerCase().includes('no company is linked')) {
      return 'This HR account has no company linked. Please contact your platform administrator.'
    }
    return 'No company profile was found for this HR account. Please contact your platform administrator.'
  }

  return error.message
}

function formatVerificationStatus(status: string): string {
  if (status.toUpperCase() === 'PENDING') return 'Pending Verification'

  return status
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function CompanyProfile() {
  const [company, setCompany] = useState<Company | null>(null)
  const [savedCompany, setSavedCompany] = useState<Company | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [verificationFile, setVerificationFile] = useState<File | null>(null)
  const [isUploadingVerification, setIsUploadingVerification] = useState(false)
  const [verificationMessage, setVerificationMessage] = useState('')
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    let isCurrent = true

    setIsLoading(true)
    setLoadError('')

    requestJson<CompanyApiResponse>('/api/hr/company/')
      .then((data) => {
        if (!isCurrent) return

        const loadedCompany = fromApiCompany(data)
        setCompany(loadedCompany)
        setSavedCompany(loadedCompany)
      })
      .catch((error: unknown) => {
        if (isCurrent) setLoadError(getCompanyErrorMessage(error))
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [loadAttempt])

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target

    setCompany((previous) => previous ? ({
      ...previous,
      [name]: value,
    }) : previous)
    setSaveError('')
    setSuccessMessage('')
  }

  const handleVerificationUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!verificationFile || isUploadingVerification) return

    setIsUploadingVerification(true)
    setVerificationMessage('')

    try {
      const formData = new FormData()
      formData.append('verification_document', verificationFile)
      const updatedData = await requestJson<CompanyApiResponse>(
        '/api/hr/company/verification-document',
        { method: 'PUT', body: formData },
      )
      const updatedCompany = fromApiCompany(updatedData)
      setCompany(updatedCompany)
      setSavedCompany(updatedCompany)
      setVerificationFile(null)
      setVerificationMessage('Company verification document uploaded.')
    } catch (error) {
      setVerificationMessage(getCompanyErrorMessage(error))
    } finally {
      setIsUploadingVerification(false)
    }
  }

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!company || isSaving) return

    setIsSaving(true)
    setSaveError('')
    setSuccessMessage('')

    try {
      const updatedData = await requestJson<CompanyApiResponse>(
        '/api/hr/company/',
        {
          method: 'PATCH',
          body: toApiCompany(company),
        },
      )
      const updatedCompany = fromApiCompany(updatedData)

      setCompany(updatedCompany)
      setSavedCompany(updatedCompany)
      setIsEditing(false)
      setSuccessMessage('Company profile updated successfully.')
    } catch (error) {
      setSaveError(getCompanyErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    if (!savedCompany) return

    setCompany({ ...savedCompany })
    setIsEditing(false)
    setSaveError('')
    setSuccessMessage('')
  }

  const logoFallback = savedCompany?.name.trim().slice(0, 3).toUpperCase() || 'LOGO'

  return (
    <div className="company-page">
      <HRSidebar
        activePage="company"
        className="company-sidebar"
      />

      <main className="company-main">
        <header className="company-header">
          <div>
            <h1>Company Profile</h1>
            <p>Manage your company information</p>
          </div>

          {!isEditing && company && (
            <button
              type="button"
              className="company-button"
              onClick={() => setIsEditing(true)}
            >
              Edit Profile
            </button>
          )}
        </header>

        {isLoading && (
          <p className="company-feedback company-feedback-loading" role="status">
            Loading company profile...
          </p>
        )}

        {!isLoading && loadError && (
          <div className="company-feedback company-feedback-error" role="alert">
            <p>{loadError}</p>
            <button
              type="button"
              className="company-button"
              onClick={() => setLoadAttempt((attempt) => attempt + 1)}
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && !loadError && company && savedCompany && (
          <>
        <section className="company-stats">
          <div className="company-stat-card">
            <h3>Company Status</h3>
            <p>{formatVerificationStatus(savedCompany.verificationStatus)}</p>
          </div>

          <div className="company-stat-card">
            <h3>Company Size</h3>
            <p>{savedCompany.size || 'Not provided'}</p>
          </div>

          <div className="company-stat-card">
            <h3>Industry</h3>
            <p>{savedCompany.industry}</p>
          </div>
        </section>

        <section className="company-card">
          <div className="company-card-heading">
            <div className="company-identity">
              <div className="company-logo-preview"><span>{logoFallback}</span></div>

              <div>
                <h2>{savedCompany.name}</h2>
                <p>Company Information</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <p className="required-note">
              <span className="required-star">*</span> Required fields
            </p>

            <h3>Company Information</h3>

            <div className="company-form">
              <div className="company-field">
                <label>
                  Company Name <span className="required-star">*</span>
                </label>
                <input type="text" name="name" value={company.name}
                  onChange={handleChange} disabled={!isEditing || isSaving} required />
              </div>

              <div className="company-field">
                <label>Website</label>
                <input type="url" name="website" value={company.website}
                  onChange={handleChange} disabled={!isEditing || isSaving} />
              </div>

              <div className="company-field">
                <label>
                  Industry <span className="required-star">*</span>
                </label>
                <input type="text" name="industry" value={company.industry}
                  onChange={handleChange} disabled={!isEditing || isSaving} required />
              </div>

              <div className="company-field">
                <label>Company Size</label>
                <input type="text" name="size" value={company.size}
                  onChange={handleChange} disabled={!isEditing || isSaving} />
              </div>

              <div className="company-field">
                <label>Headquarters</label>
                <input type="text" name="headquarters" value={company.headquarters}
                  onChange={handleChange} disabled={!isEditing || isSaving} />
              </div>

              <div className="company-field">
                <label>
                  Country <span className="required-star">*</span>
                </label>
                <input type="text" name="country" value={company.country}
                  onChange={handleChange} disabled={!isEditing || isSaving} required />
              </div>

            </div>

            <h3>Recruitment Information</h3>

            <div className="company-form">
              <div className="company-field">
                <label>
                  HR Contact Name <span className="required-star">*</span>
                </label>
                <input type="text" name="contactName" value={company.contactName}
                  onChange={handleChange} disabled={!isEditing || isSaving} required />
              </div>

              <div className="company-field">
                <label>
                  HR Designation <span className="required-star">*</span>
                </label>
                <input type="text" name="designation" value={company.designation}
                  onChange={handleChange} disabled={!isEditing || isSaving} required />
              </div>

              <div className="company-field">
                <label>
                  Recruitment Email <span className="required-star">*</span>
                </label>
                <input type="email" name="email" value={company.email}
                  onChange={handleChange} disabled={!isEditing || isSaving} required />
              </div>

              <div className="company-field">
                <label>Recruitment Contact Number</label>
                <input type="tel" name="phone" value={company.phone}
                  onChange={handleChange} disabled={!isEditing || isSaving}
                  maxLength={20} />
              </div>
            </div>

            {isEditing && (
              <div className="company-actions">
                <button type="submit" className="company-button" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>

                <button type="button" className="company-button-secondary"
                  onClick={handleCancel} disabled={isSaving}>
                  Cancel
                </button>
              </div>
            )}

            {saveError && (
              <p className="company-feedback company-feedback-error" role="alert">
                {saveError}
              </p>
            )}

            {successMessage && (
              <p className="company-feedback company-feedback-success" role="status">
                {successMessage}
              </p>
            )}
          </form>
        </section>

        <section className="company-card">
          <div className="company-card-heading">
            <h2>Company Verification</h2>
            <p>
              {savedCompany.hasVerificationDocument
                ? 'A verification document has been submitted.'
                : 'Upload a PDF document for administrator review.'}
            </p>
          </div>
          {!savedCompany.hasVerificationDocument && (
            <form onSubmit={handleVerificationUpload}>
              <label className="company-field">
                Verification document (PDF, max 5 MB)
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  onChange={(event) => {
                    setVerificationFile(event.target.files?.[0] ?? null)
                    setVerificationMessage('')
                  }}
                  disabled={isUploadingVerification}
                />
              </label>
              <button
                type="submit"
                className="company-button"
                disabled={!verificationFile || isUploadingVerification}
              >
                {isUploadingVerification ? 'Uploading...' : 'Upload Document'}
              </button>
            </form>
          )}
          {verificationMessage && (
            <p
              className={`company-feedback ${verificationMessage.includes('uploaded') ? 'company-feedback-success' : 'company-feedback-error'}`}
              role={verificationMessage.includes('uploaded') ? 'status' : 'alert'}
            >
              {verificationMessage}
            </p>
          )}
        </section>
          </>
        )}
      </main>
    </div>
  )
}

export default CompanyProfile
