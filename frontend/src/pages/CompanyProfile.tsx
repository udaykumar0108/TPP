
import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import './CompanyProfile.css'

type Company = {
  name: string
  website: string
  industry: string
  size: string
  headquarters: string
  location: string
  email: string
  contactName: string
  phone: string
  designation: string
  description: string
}

const initialCompany: Company = {
  name: 'ABC Solutions',
  website: 'https://www.abcsolutions.com',
  industry: 'Information Technology',
  size: '100-500 Employees',
  headquarters: 'Hyderabad',
  location: 'Hyderabad, India',
  email: 'hr@abcsolutions.com',
  contactName: 'Priya Sharma',
  phone: '9876543210',
  designation: 'HR Manager',
  description:
    'We are a technology company focused on building innovative software solutions.'
}

function CompanyProfile() {
  const [company, setCompany] = useState<Company>(initialCompany)
  const [savedCompany, setSavedCompany] = useState<Company>(initialCompany)
  const [logoPreview, setLogoPreview] = useState('')
  const [savedLogo, setSavedLogo] = useState('')
  const [isEditing, setIsEditing] = useState(false)

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target

    setCompany((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const handleLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) return

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
      alert('Please select a PNG, JPG, or WEBP image.')
      event.target.value = ''
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Logo size must be 2 MB or less.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoPreview(reader.result)
      }
    }

    reader.readAsDataURL(file)
  }

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setSavedCompany({ ...company })
    setSavedLogo(logoPreview)
    setIsEditing(false)

    alert('Company profile updated successfully!')
  }

  const handleCancel = () => {
    setCompany({ ...savedCompany })
    setLogoPreview(savedLogo)
    setIsEditing(false)
  }

  return (
    <div className="company-page">
      <aside className="company-sidebar">
        <h2>TPP</h2>
        <p>Training &amp; Placement Platform</p>

        <nav>
          <p>Dashboard</p>
          <p>Company Profile</p>
          <p>Recruiters</p>
          <p>Job Management</p>
          <p>Applications</p>
        </nav>

        <div className="company-status">HR Portal</div>
      </aside>

      <main className="company-main">
        <header className="company-header">
          <div>
            <h1>Company Profile</h1>
            <p>Manage your company information</p>
          </div>

          {!isEditing && (
            <button
              type="button"
              className="company-button"
              onClick={() => setIsEditing(true)}
            >
              Edit Profile
            </button>
          )}
        </header>

        <section className="company-stats">
          <div className="company-stat-card">
            <h3>Company Status</h3>
            <p>Verified</p>
          </div>

          <div className="company-stat-card">
            <h3>Company Size</h3>
            <p>{savedCompany.size}</p>
          </div>

          <div className="company-stat-card">
            <h3>Industry</h3>
            <p>{savedCompany.industry}</p>
          </div>
        </section>

        <section className="company-card">
          <div className="company-card-heading">
            <div className="company-identity">
              <div className="company-logo-preview">
                {savedLogo ? (
                  <img src={savedLogo} alt="Company logo" />
                ) : (
                  <span>ABC</span>
                )}
              </div>

              <div>
                <h2>{savedCompany.name}</h2>
                <p>Company Information</p>
              </div>
            </div>

            <span className="company-status">Verified</span>
          </div>

          <form onSubmit={handleSave}>
            <p className="required-note">
              <span className="required-star">*</span> Required fields
            </p>

            {isEditing && (
              <div className="company-logo-upload">
                <label>Company Logo</label>

                <div className="company-logo-upload-row">
                  <div className="company-logo-preview">
                    {logoPreview ? (
                      <img
                        src={logoPreview}
                        alt="Selected company logo"
                      />
                    ) : (
                      <span>ABC</span>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="companyLogo"
                      className="company-button company-upload-label"
                    >
                      {logoPreview ? 'Replace Logo' : 'Upload Logo'}
                    </label>

                    <input
                      id="companyLogo"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoChange}
                      className="company-file-input"
                    />

                    <p className="company-help-text">
                      PNG, JPG or WEBP. Maximum size: 2 MB.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="company-form">
              <div className="company-field">
                <label>
                  Company Name <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={company.name}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="company-field">
                <label>
                  Website <span className="required-star">*</span>
                </label>
                <input
                  type="url"
                  name="website"
                  value={company.website}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="company-field">
                <label>
                  Industry <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  name="industry"
                  value={company.industry}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="company-field">
                <label>
                  Company Size <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  name="size"
                  value={company.size}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="company-field">
                <label>
                  Headquarters <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  name="headquarters"
                  value={company.headquarters}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="company-field">
                <label>
                  Location <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  name="location"
                  value={company.location}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="company-field">
                <label>
                  HR Contact Name <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  name="contactName"
                  value={company.contactName}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="company-field">
                <label>
                  HR Email <span className="required-star">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={company.email}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="company-field">
                <label>
                  HR Phone Number <span className="required-star">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={company.phone}
                  onChange={handleChange}
                  disabled={!isEditing}
                  pattern="[0-9]{10}"
                  maxLength={10}
                  minLength={10}
                  title="Enter a 10-digit phone number"
                  required
                />
              </div>

              <div className="company-field">
                <label>Designation</label>
                <input
                  type="text"
                  name="designation"
                  value={company.designation}
                  onChange={handleChange}
                  disabled={!isEditing}
                />
              </div>

              <div className="company-field company-full-width">
                <label>Company Description</label>
                <textarea
                  name="description"
                  value={company.description}
                  onChange={handleChange}
                  disabled={!isEditing}
                  rows={4}
                />
              </div>
            </div>

            {isEditing && (
              <div className="company-actions">
                <button type="submit" className="company-button">
                  Save Changes
                </button>

                <button
                  type="button"
                  className="company-button-secondary"
                  onClick={handleCancel}
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </section>
      </main>
    </div>
  )
}

export default CompanyProfile
