
import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ApiError, requestJson } from '../api/client'
import HRSidebar from './HRSidebar'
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

type RecruiterApiResponse = {
  id: number
  company_id: number
  full_name: string
  email: string
  phone: string
  designation: string
  is_active: boolean
  created_at: string
  updated_at: string
}

type RecruiterPayload = Pick<
  RecruiterApiResponse,
  'full_name' | 'email' | 'phone' | 'designation'
>

const emptyForm: RecruiterForm = {
  fullName: '',
  email: '',
  phone: '',
  designation: '',
}

function fromApiRecruiter(data: RecruiterApiResponse): Recruiter {
  return {
    id: data.id,
    fullName: data.full_name,
    email: data.email,
    phone: data.phone,
    designation: data.designation,
    active: data.is_active,
  }
}

function toApiRecruiter(form: RecruiterForm): RecruiterPayload {
  return {
    full_name: form.fullName.trim(),
    email: form.email.trim().toLowerCase(),
    phone: form.phone.trim(),
    designation: form.designation.trim(),
  }
}

function getRecruiterErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'The recruiter request could not be completed. Please try again.'
  }

  if (error.status === 401) {
    return 'Your sign-in session is invalid or expired. Please sign in again.'
  }

  if (error.status === 403) {
    return 'Your HR account does not have permission to manage recruiters.'
  }

  if (error.status === 404) {
    if (error.message.toLowerCase().includes('no company is linked')) {
      return 'This HR account has no company linked. Please contact your platform administrator.'
    }
    return 'The recruiter was not found for your company.'
  }

  if (error.status === 409) {
    return 'This recruiter email already exists for your company.'
  }

  return error.message
}

function RecruiterManagement() {
  const [recruiters, setRecruiters] = useState<Recruiter[]>([])
  const [form, setForm] = useState<RecruiterForm>(emptyForm)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [selectedRecruiterId, setSelectedRecruiterId] = useState<number | null>(null)
  const [viewRecruiter, setViewRecruiter] = useState<Recruiter | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [formError, setFormError] = useState('')
  const [viewError, setViewError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusUpdatingId, setStatusUpdatingId] = useState<number | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isCurrent = true

    setIsLoading(true)
    setLoadError('')

    requestJson<RecruiterApiResponse[]>('/api/hr/recruiters/')
      .then((data) => {
        if (isCurrent) setRecruiters(data.map(fromApiRecruiter))
      })
      .catch((error: unknown) => {
        if (isCurrent) setLoadError(getRecruiterErrorMessage(error))
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [reloadKey])

  useEffect(() => {
    if (selectedRecruiterId === null) return

    let isCurrent = true
    setIsLoadingDetails(true)
    setViewError('')

    requestJson<RecruiterApiResponse>(`/api/hr/recruiters/${selectedRecruiterId}`)
      .then((data) => {
        if (isCurrent) setViewRecruiter(fromApiRecruiter(data))
      })
      .catch((error: unknown) => {
        if (isCurrent) setViewError(getRecruiterErrorMessage(error))
      })
      .finally(() => {
        if (isCurrent) setIsLoadingDetails(false)
      })

    return () => {
      isCurrent = false
    }
  }, [selectedRecruiterId])

  const activeCount = recruiters.filter((recruiter) => recruiter.active).length
  const inactiveCount = recruiters.length - activeCount

  const filteredRecruiters = recruiters.filter((recruiter) => {
    const search = searchTerm.toLowerCase().trim()

    const matchesSearch =
      recruiter.fullName.toLowerCase().includes(search) ||
      recruiter.email.toLowerCase().includes(search) ||
      recruiter.designation.toLowerCase().includes(search)

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && recruiter.active) ||
      (statusFilter === 'inactive' && !recruiter.active)

    return matchesSearch && matchesStatus
  })

  const openAddForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setFormError('')
    setNotice(null)
    setIsFormOpen(true)
  }

  const openEditForm = (recruiter: Recruiter) => {
    setForm({
      fullName: recruiter.fullName,
      email: recruiter.email,
      phone: recruiter.phone,
      designation: recruiter.designation,
    })

    setEditingId(recruiter.id)
    setFormError('')
    setNotice(null)
    setIsFormOpen(true)
    setSelectedRecruiterId(null)
    setViewRecruiter(null)
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))

    setFormError('')
  }

  const closeForm = () => {
    if (isSubmitting) return
    setIsFormOpen(false)
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const cleanedForm = {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      designation: form.designation.trim(),
    }

    if (
      !cleanedForm.fullName ||
      !cleanedForm.email ||
      !cleanedForm.phone ||
      !cleanedForm.designation
    ) {
      setFormError('Please fill in all required fields.')
      return
    }

    if (!/^[0-9]{10}$/.test(cleanedForm.phone)) {
      setFormError('Please enter a valid 10-digit phone number.')
      return
    }

    const duplicateEmail = recruiters.some(
      (recruiter) =>
        recruiter.email.toLowerCase() === cleanedForm.email &&
        recruiter.id !== editingId,
    )

    if (duplicateEmail) {
      setFormError('This email address is already registered.')
      return
    }

    setIsSubmitting(true)
    setFormError('')

    try {
      const payload = toApiRecruiter(cleanedForm)

      if (editingId !== null) {
        await requestJson<RecruiterApiResponse>(`/api/hr/recruiters/${editingId}`, {
          method: 'PATCH',
          body: payload,
        })
        setNotice({ type: 'success', message: 'Recruiter updated successfully.' })
      } else {
        await requestJson<RecruiterApiResponse>('/api/hr/recruiters/', {
          method: 'POST',
          body: payload,
        })
        setNotice({ type: 'success', message: 'Recruiter added successfully.' })
      }

      setIsFormOpen(false)
      setEditingId(null)
      setForm(emptyForm)
      setReloadKey((key) => key + 1)
    } catch (error) {
      setFormError(getRecruiterErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  const toggleStatus = async (recruiter: Recruiter) => {
    const action = recruiter.active ? 'deactivate' : 'activate'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${recruiter.fullName}?`,
    )

    if (!confirmed) return

    setStatusUpdatingId(recruiter.id)
    setNotice(null)

    try {
      const isActive = !recruiter.active
      await requestJson<RecruiterApiResponse>(
        `/api/hr/recruiters/${recruiter.id}/status?is_active=${isActive}`,
        { method: 'PATCH' },
      )
      setNotice({
        type: 'success',
        message: `Recruiter ${isActive ? 'activated' : 'deactivated'} successfully.`,
      })
      setReloadKey((key) => key + 1)
    } catch (error) {
      setNotice({ type: 'error', message: getRecruiterErrorMessage(error) })
    } finally {
      setStatusUpdatingId(null)
    }
  }

  return (
    <div className="recruiter-page">
      <HRSidebar
        activePage="recruiters"
        className="recruiter-sidebar"
      />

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
            disabled={isLoading}
          >
            + Add Recruiter
          </button>
        </header>

        {notice && (
          <div className={`recruiter-notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
            <span>{notice.message}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message">
              ×
            </button>
          </div>
        )}

        <section className="recruiter-stats">
          <div className="recruiter-stat-card">
            <span>Total Recruiters</span>
            <h2>{isLoading ? '—' : recruiters.length}</h2>
          </div>

          <div className="recruiter-stat-card">
            <span>Active Recruiters</span>
            <h2>{isLoading ? '—' : activeCount}</h2>
          </div>

          <div className="recruiter-stat-card">
            <span>Inactive Recruiters</span>
            <h2>{isLoading ? '—' : inactiveCount}</h2>
          </div>
        </section>

        <section className="recruiter-card">
          <div className="recruiter-card-heading">
            <div>
              <h2>Recruiter List</h2>
              <p>View and manage registered recruiters</p>
            </div>
          </div>

          <div className="recruiter-filters">
            <input
              type="search"
              placeholder="Search by name, email or designation..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search recruiters"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter recruiters by status"
            >
              <option value="all">All Recruiters</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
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
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="recruiter-empty" role="status">
                      Loading recruiters...
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={6} className="recruiter-empty" role="alert">
                      <p>{loadError}</p>
                      <button
                        type="button"
                        className="recruiter-primary-button"
                        onClick={() => setReloadKey((key) => key + 1)}
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ) : filteredRecruiters.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="recruiter-empty">
                      No recruiters found.
                    </td>
                  </tr>
                ) : (
                  filteredRecruiters.map((recruiter) => (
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
                            onClick={() => {
                              setSelectedRecruiterId(recruiter.id)
                              setViewRecruiter(null)
                              setViewError('')
                            }}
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

                          <button
                            type="button"
                            className={
                              recruiter.active
                                ? 'recruiter-deactivate-button'
                                : 'recruiter-activate-button'
                            }
                            onClick={() => toggleStatus(recruiter)}
                            disabled={statusUpdatingId !== null}
                          >
                            {statusUpdatingId === recruiter.id
                              ? 'Updating...'
                              : recruiter.active ? 'Deactivate' : 'Activate'}
                          </button>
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
            <section
              className="recruiter-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="recruiter-form-title"
            >
              <div className="recruiter-modal-heading">
                <div>
                  <h2 id="recruiter-form-title">
                    {editingId !== null ? 'Edit Recruiter' : 'Add Recruiter'}
                  </h2>
                  <p>Enter the recruiter information below</p>
                </div>

                <button
                  type="button"
                  className="recruiter-close-button"
                  onClick={closeForm}
                  aria-label="Close form"
                  disabled={isSubmitting}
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
                      disabled={isSubmitting}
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
                      disabled={isSubmitting}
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
                      disabled={isSubmitting}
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
                      disabled={isSubmitting}
                      required
                    />
                  </div>
                </div>

                {formError && (
                  <p className="recruiter-form-error" role="alert">
                    {formError}
                  </p>
                )}

                <div className="recruiter-modal-actions">
                  <button
                    type="button"
                    className="recruiter-cancel-button"
                    onClick={closeForm}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="recruiter-primary-button"
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? 'Saving...'
                      : editingId !== null ? 'Save Changes' : 'Add Recruiter'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {selectedRecruiterId !== null && (
          <div className="recruiter-modal-backdrop">
            <section
              className="recruiter-modal recruiter-view-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="recruiter-details-title"
            >
              <div className="recruiter-modal-heading">
                <div>
                  <h2 id="recruiter-details-title">Recruiter Details</h2>
                  <p>Complete recruiter information</p>
                </div>

                <button
                  type="button"
                  className="recruiter-close-button"
                  onClick={() => {
                    setSelectedRecruiterId(null)
                    setViewRecruiter(null)
                  }}
                  aria-label="Close details"
                >
                  ×
                </button>
              </div>

              {isLoadingDetails ? (
                <p className="recruiter-feedback" role="status">
                  Loading recruiter details...
                </p>
              ) : viewError ? (
                <p className="recruiter-feedback error" role="alert">
                  {viewError}
                </p>
              ) : viewRecruiter ? (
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
              ) : null}

              <div className="recruiter-modal-actions">
                <button
                  type="button"
                  className="recruiter-cancel-button"
                  onClick={() => {
                    setSelectedRecruiterId(null)
                    setViewRecruiter(null)
                  }}
                >
                  Close
                </button>

                <button
                  type="button"
                  className="recruiter-primary-button"
                  onClick={() => {
                    if (viewRecruiter) openEditForm(viewRecruiter)
                  }}
                  disabled={!viewRecruiter || isLoadingDetails}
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
