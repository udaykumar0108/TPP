
import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import './RecruiterManagement.css'

type Recruiter = {
  id: number
  fullName: string
  email: string
  phone: string
  designation: string
  active: boolean
}

type RecruiterForm = {
  fullName: string
  email: string
  phone: string
  designation: string
}

const initialRecruiters: Recruiter[] = [
  {
    id: 1,
    fullName: 'Priya Sharma',
    email: 'priya@abcsolutions.com',
    phone: '9876543210',
    designation: 'HR Manager',
    active: true
  },
  {
    id: 2,
    fullName: 'Rahul Kumar',
    email: 'rahul@abcsolutions.com',
    phone: '9876501234',
    designation: 'Talent Acquisition Specialist',
    active: true
  },
  {
    id: 3,
    fullName: 'Sneha Reddy',
    email: 'sneha@abcsolutions.com',
    phone: '9876512345',
    designation: 'Technical Recruiter',
    active: false
  }
]

const emptyForm: RecruiterForm = {
  fullName: '',
  email: '',
  phone: '',
  designation: ''
}

function RecruiterManagement() {
  const [recruiters, setRecruiters] =
    useState<Recruiter[]>(initialRecruiters)

  const [form, setForm] = useState<RecruiterForm>(emptyForm)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [viewRecruiter, setViewRecruiter] =
    useState<Recruiter | null>(null)

  // Demo permission. Backend permission will be checked later.
  const canManageStatus = true

  const activeCount = recruiters.filter(
    (recruiter) => recruiter.active
  ).length

  const inactiveCount = recruiters.length - activeCount

  const openAddForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setIsFormOpen(true)
  }

  const openEditForm = (recruiter: Recruiter) => {
    setForm({
      fullName: recruiter.fullName,
      email: recruiter.email,
      phone: recruiter.phone,
      designation: recruiter.designation
    })

    setEditingId(recruiter.id)
    setIsFormOpen(true)
    setViewRecruiter(null)
  }

  const handleChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const closeForm = () => {
    setIsFormOpen(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (editingId !== null) {
      setRecruiters((previous) =>
        previous.map((recruiter) =>
          recruiter.id === editingId
            ? { ...recruiter, ...form }
            : recruiter
        )
      )

      alert('Recruiter updated successfully!')
    } else {
      const newRecruiter: Recruiter = {
        id: Date.now(),
        ...form,
        active: true
      }

      setRecruiters((previous) => [
        newRecruiter,
        ...previous
      ])

      alert('Recruiter added successfully!')
    }

    closeForm()
  }

  const toggleStatus = (id: number) => {
    if (!canManageStatus) {
      alert('You do not have permission to change recruiter status.')
      return
    }

    setRecruiters((previous) =>
      previous.map((recruiter) =>
        recruiter.id === id
          ? { ...recruiter, active: !recruiter.active }
          : recruiter
      )
    )
  }

  return (
    <div className="recruiter-page">
      <aside className="recruiter-sidebar">
        <h2>TPP</h2>
        <p>Training &amp; Placement Platform</p>

        <nav>
          <a
            href="/hr-dashboard.html"
            className="recruiter-nav-link"
          >
            Dashboard
          </a>

          <a
            href="/company-profile.html"
            className="recruiter-nav-link"
          >
            Company Profile
          </a>

          <a
            href="/recruiter-management.html"
            className="recruiter-nav-link active-nav"
          >
            Recruiters
          </a>

          <a href="#" className="recruiter-nav-link">
            Job Management
          </a>

          <a href="#" className="recruiter-nav-link">
            Applications
          </a>
        </nav>

        <div className="recruiter-portal">HR Portal</div>
      </aside>

      <main className="recruiter-main">
        <header className="recruiter-header">
          <div>
            <h1>Recruiter Management</h1>
            <p>Manage your company's recruiters</p>
          </div>

          <button
            type="button"
            className="recruiter-primary-button"
            onClick={openAddForm}
          >
            + Add Recruiter
          </button>
        </header>

        <section className="recruiter-stats">
          <div className="recruiter-stat-card">
            <span>Total Recruiters</span>
            <h2>{recruiters.length}</h2>
          </div>

          <div className="recruiter-stat-card">
            <span>Active Recruiters</span>
            <h2>{activeCount}</h2>
          </div>

          <div className="recruiter-stat-card">
            <span>Inactive Recruiters</span>
            <h2>{inactiveCount}</h2>
          </div>
        </section>

        <section className="recruiter-card">
          <div className="recruiter-card-heading">
            <div>
              <h2>Recruiter List</h2>
              <p>View and manage registered recruiters</p>
            </div>
          </div>

          <div className="recruiter-table-wrapper">
            <table className="recruiter-table">
              <thead>
                <tr>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Designation</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {recruiters.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="recruiter-empty">
                      No recruiters found. Click Add Recruiter to begin.
                    </td>
                  </tr>
                ) : (
                  recruiters.map((recruiter) => (
                    <tr key={recruiter.id}>
                      <td className="recruiter-name">
                        {recruiter.fullName}
                      </td>

                      <td>{recruiter.email}</td>
                      <td>{recruiter.phone}</td>
                      <td>{recruiter.designation}</td>

                      <td>
                        <span
                          className={
                            recruiter.active
                              ? 'recruiter-status active'
                              : 'recruiter-status inactive'
                          }
                        >
                          {recruiter.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td>
                        <div className="recruiter-row-actions">
                          <button
                            type="button"
                            className="recruiter-view-button"
                            onClick={() => setViewRecruiter(recruiter)}
                          >
                            View
                          </button>

                          <button
                            type="button"
                            className="recruiter-edit-button"
                            onClick={() => openEditForm(recruiter)}
                          >
                            Edit
                          </button>

                          {canManageStatus && (
                            <button
                              type="button"
                              className={
                                recruiter.active
                                  ? 'recruiter-deactivate-button'
                                  : 'recruiter-activate-button'
                              }
                              onClick={() => toggleStatus(recruiter.id)}
                            >
                              {recruiter.active
                                ? 'Deactivate'
                                : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {isFormOpen && (
          <div className="recruiter-modal-backdrop">
            <section className="recruiter-modal">
              <div className="recruiter-modal-heading">
                <div>
                  <h2>
                    {editingId !== null
                      ? 'Edit Recruiter'
                      : 'Add Recruiter'}
                  </h2>
                  <p>Enter the recruiter information below</p>
                </div>

                <button
                  type="button"
                  className="recruiter-close-button"
                  onClick={closeForm}
                  aria-label="Close form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="recruiter-form-grid">
                  <div className="recruiter-field">
                    <label htmlFor="fullName">
                      Full Name <span>*</span>
                    </label>

                    <input
                      id="fullName"
                      type="text"
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      placeholder="Enter full name"
                      required
                    />
                  </div>

                  <div className="recruiter-field">
                    <label htmlFor="email">
                      Email <span>*</span>
                    </label>

                    <input
                      id="email"
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="Enter email address"
                      required
                    />
                  </div>

                  <div className="recruiter-field">
                    <label htmlFor="phone">
                      Phone <span>*</span>
                    </label>

                    <input
                      id="phone"
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="10-digit phone number"
                      pattern="[0-9]{10}"
                      minLength={10}
                      maxLength={10}
                      title="Enter a 10-digit phone number"
                      required
                    />
                  </div>

                  <div className="recruiter-field">
                    <label htmlFor="designation">
                      Designation <span>*</span>
                    </label>

                    <input
                      id="designation"
                      type="text"
                      name="designation"
                      value={form.designation}
                      onChange={handleChange}
                      placeholder="Enter designation"
                      required
                    />
                  </div>
                </div>

                <div className="recruiter-modal-actions">
                  <button
                    type="button"
                    className="recruiter-cancel-button"
                    onClick={closeForm}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="recruiter-primary-button"
                  >
                    {editingId !== null
                      ? 'Save Changes'
                      : 'Add Recruiter'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {viewRecruiter && (
          <div className="recruiter-modal-backdrop">
            <section className="recruiter-modal recruiter-view-modal">
              <div className="recruiter-modal-heading">
                <div>
                  <h2>Recruiter Details</h2>
                  <p>Complete recruiter information</p>
                </div>

                <button
                  type="button"
                  className="recruiter-close-button"
                  onClick={() => setViewRecruiter(null)}
                  aria-label="Close details"
                >
                  ×
                </button>
              </div>

              <div className="recruiter-details">
                <div>
                  <span>Full Name</span>
                  <strong>{viewRecruiter.fullName}</strong>
                </div>

                <div>
                  <span>Email</span>
                  <strong>{viewRecruiter.email}</strong>
                </div>

                <div>
                  <span>Phone</span>
                  <strong>{viewRecruiter.phone}</strong>
                </div>

                <div>
                  <span>Designation</span>
                  <strong>{viewRecruiter.designation}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>
                    {viewRecruiter.active ? 'Active' : 'Inactive'}
                  </strong>
                </div>
              </div>

              <div className="recruiter-modal-actions">
                <button
                  type="button"
                  className="recruiter-cancel-button"
                  onClick={() => setViewRecruiter(null)}
                >
                  Close
                </button>

                <button
                  type="button"
                  className="recruiter-primary-button"
                  onClick={() => openEditForm(viewRecruiter)}
                >
                  Edit Recruiter
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}

export default RecruiterManagement
