
import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import './CompanyProfile.css'

type Company = {
  name: string
  website: string
  industry: string
  size: string
  location: string
  email: string
  designation: string
  description: string
}

const initialCompany: Company = {
  name: 'ABC Solutions',
  website: 'https://www.abcsolutions.com',
  industry: 'Information Technology',
  size: '100-500 Employees',
  location: 'Hyderabad, India',
  email: 'hr@abcsolutions.com',
  designation: 'HR Manager',
  description:
    'We are a technology company focused on building innovative software solutions.'
}

function CompanyProfile() {
  const [company, setCompany] = useState<Company>(initialCompany)
  const [savedCompany, setSavedCompany] = useState<Company>(initialCompany)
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

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setSavedCompany({ ...company })
    setIsEditing(false)

    alert('Company profile updated successfully!')
  }

  const handleCancel = () => {
    setCompany({ ...savedCompany })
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
            <div>
              <h2>{savedCompany.name}</h2>
              <p>Company Information</p>
            </div>

            <span className="company-status">Verified</span>
          </div>

          <form onSubmit={handleSave}>

            <p className="required-note">
              <span className="required-star">*</span> Required fields
            </p>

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

                <button
                  type="submit"
                  className="company-button"
                >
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
