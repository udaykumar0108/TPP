
import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

type SavedJob = {
  id: string
  [key: string]: unknown
}

type JobForm = {
  companyName: string
  title: string
  description: string
  category: string
  employmentType: string
  workMode: string
  location: string
  salary: string
  currency: string
  skills: string
  degree: string
  branches: string
  graduationYears: string
  cgpa: string
  backlogs: string
  experience: string
  deadline: string
  targetColleges: string
  visibility: string
  recruitmentStages: string
  contactInformation: string
}

type NavigationState = {
  jobId?: string
}

function toField(value: unknown): string {
  if (value === null || value === undefined) return ''

  if (Array.isArray(value)) {
    return value.join(', ')
  }

  return String(value)
}

function getTodayDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getJobForm(jobId?: string): JobForm | null {
  if (!jobId) return null

  try {
    const storedData = localStorage.getItem('tpp_jobs')

    if (!storedData) return null

    const savedJobs: SavedJob[] = JSON.parse(storedData)

    if (!Array.isArray(savedJobs)) return null

    const selectedJob = savedJobs.find(
      (item) => item.id === jobId
    )

    if (!selectedJob) return null

    return {
      companyName: toField(
        selectedJob.companyName ?? selectedJob.company
      ),
      title: toField(selectedJob.title),
      description: toField(selectedJob.description),
      category: toField(selectedJob.category),
      employmentType: toField(selectedJob.employmentType),
      workMode: toField(selectedJob.workMode),
      location: toField(selectedJob.location),
      salary: toField(selectedJob.salary),
      currency: toField(selectedJob.currency) || 'INR',
      skills: toField(selectedJob.skills),
      degree: toField(selectedJob.degree),
      branches: toField(selectedJob.branches),
      graduationYears: toField(selectedJob.graduationYears),
      cgpa: toField(selectedJob.cgpa),
      backlogs: toField(selectedJob.backlogs),
      experience: toField(selectedJob.experience),
      deadline: toField(selectedJob.deadline),
      targetColleges: toField(selectedJob.targetColleges),
      visibility: toField(selectedJob.visibility) || 'Public',
      recruitmentStages: toField(selectedJob.recruitmentStages),
      contactInformation: toField(selectedJob.contactInformation),
    }
  } catch (error) {
    console.error('Unable to load job:', error)
    return null
  }
}

function EditJob() {
  const navigate = useNavigate()
  const location = useLocation()

  const navigationState =
    location.state as NavigationState | null

  const jobId = navigationState?.jobId

  const [job, setJob] = useState<JobForm | null>(() =>
    getJobForm(jobId)
  )

  const [error, setError] = useState('')

  const handleChange = (
    field: keyof JobForm,
    value: string
  ) => {
    setJob((previousJob) =>
      previousJob
        ? { ...previousJob, [field]: value }
        : previousJob
    )

    setError('')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!job || !jobId) return

    // Required field validation.
    if (
      !job.companyName.trim() ||
      !job.title.trim() ||
      !job.description.trim() ||
      !job.employmentType ||
      !job.workMode ||
      !job.location.trim() ||
      !job.graduationYears.trim() ||
      !job.deadline
    ) {
      setError('Please fill in all required fields.')
      return
    }

    if (job.deadline < getTodayDate()) {
      setError('Application deadline cannot be in the past.')
      return
    }

    if (
      job.visibility === 'Restricted' &&
      !job.targetColleges.trim()
    ) {
      setError(
        'Please enter target colleges for restricted jobs.'
      )
      return
    }

    try {
      const storedData = localStorage.getItem('tpp_jobs')

      const savedJobs: SavedJob[] = storedData
        ? JSON.parse(storedData)
        : []

      if (!Array.isArray(savedJobs)) {
        setError('Unable to read saved jobs. Please try again.')
        return
      }

      const selectedJobExists = savedJobs.some(
        (savedJob) => savedJob.id === jobId
      )

      if (!selectedJobExists) {
        setError('Selected job was not found.')
        return
      }

      // Update only the selected job.
      // Existing ID, status and timestamps are preserved.
      const updatedJobs = savedJobs.map((savedJob) =>
        savedJob.id === jobId
          ? {
              ...savedJob,
              ...job,
            }
          : savedJob
      )

      localStorage.setItem(
        'tpp_jobs',
        JSON.stringify(updatedJobs)
      )

      alert('Job updated successfully!')
      navigate('/jobs/list')
    } catch (saveError) {
      console.error('Unable to update job:', saveError)
      setError('Unable to save changes. Please try again.')
    }
  }

  const inputClass =
    'mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

  const labelClass =
    'block text-sm font-semibold text-slate-700'

  if (!job) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800">
            Job Not Found
          </h1>

          <p className="mt-3 text-slate-500">
            The selected job could not be found. Please go back
            to the Job List and select a job again.
          </p>

          <button
            type="button"
            onClick={() => navigate('/jobs/list')}
            className="mt-6 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Back to Job List
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-blue-600">
            Job Management / Edit Job
          </p>

          <h1 className="text-3xl font-bold text-slate-800">
            Edit Job
          </h1>

          <p className="mt-2 text-slate-500">
            Update the job posting details below.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >

          {/* Basic Information */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-slate-800">
              Basic Information
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>
                  Company Name *
                </label>

                <input
                  type="text"
                  value={job.companyName}
                  onChange={(e) =>
                    handleChange('companyName', e.target.value)
                  }
                  className={inputClass}
                  placeholder="Enter company name"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Job Title *
                </label>

                <input
                  type="text"
                  value={job.title}
                  onChange={(e) =>
                    handleChange('title', e.target.value)
                  }
                  className={inputClass}
                  placeholder="Enter job title"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Job Category
                </label>

                <select
                  value={job.category}
                  onChange={(e) =>
                    handleChange('category', e.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">Select category</option>
                  <option value="IT">Information Technology</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Management">Management</option>
                  <option value="Finance">Finance</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Employment Type *
                </label>

                <select
                  value={job.employmentType}
                  onChange={(e) =>
                    handleChange('employmentType', e.target.value)
                  }
                  className={inputClass}
                  required
                >
                  <option value="">Select employment type</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Work Mode *
                </label>

                <select
                  value={job.workMode}
                  onChange={(e) =>
                    handleChange('workMode', e.target.value)
                  }
                  className={inputClass}
                  required
                >
                  <option value="">Select work mode</option>
                  <option value="On-site">On-site</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Location *
                </label>

                <input
                  type="text"
                  value={job.location}
                  onChange={(e) =>
                    handleChange('location', e.target.value)
                  }
                  className={inputClass}
                  placeholder="Enter job location"
                  required
                />
              </div>

            </div>

            <div className="mt-5">
              <label className={labelClass}>
                Job Description *
              </label>

              <textarea
                rows={5}
                value={job.description}
                onChange={(e) =>
                  handleChange('description', e.target.value)
                }
                className={inputClass}
                placeholder="Describe the job responsibilities and requirements"
                required
              />
            </div>
          </section>

          {/* Salary and Skills */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-slate-800">
              Salary and Skills
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>
                  Salary
                </label>

                <input
                  type="number"
                  min="0"
                  value={job.salary}
                  onChange={(e) =>
                    handleChange('salary', e.target.value)
                  }
                  className={inputClass}
                  placeholder="Enter salary"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Currency
                </label>

                <select
                  value={job.currency}
                  onChange={(e) =>
                    handleChange('currency', e.target.value)
                  }
                  className={inputClass}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Required Skills
                </label>

                <input
                  type="text"
                  value={job.skills}
                  onChange={(e) =>
                    handleChange('skills', e.target.value)
                  }
                  className={inputClass}
                  placeholder="Python, Django, SQL"
                />

                <p className="mt-1 text-xs text-slate-500">
                  Separate multiple skills with commas.
                </p>
              </div>

            </div>
          </section>

          {/* Eligibility */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-slate-800">
              Eligibility Criteria
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>
                  Eligible Degree
                </label>

                <input
                  type="text"
                  value={job.degree}
                  onChange={(e) =>
                    handleChange('degree', e.target.value)
                  }
                  className={inputClass}
                  placeholder="B.Tech, B.E, MCA"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Eligible Branches
                </label>

                <input
                  type="text"
                  value={job.branches}
                  onChange={(e) =>
                    handleChange('branches', e.target.value)
                  }
                  className={inputClass}
                  placeholder="CSE, IT, ECE"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Graduation Years *
                </label>

                <input
                  type="text"
                  value={job.graduationYears}
                  onChange={(e) =>
                    handleChange('graduationYears', e.target.value)
                  }
                  className={inputClass}
                  placeholder="2025, 2026"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Minimum CGPA
                </label>

                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.01"
                  value={job.cgpa}
                  onChange={(e) =>
                    handleChange('cgpa', e.target.value)
                  }
                  className={inputClass}
                  placeholder="Example: 7.0"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Backlog Criteria
                </label>

                <input
                  type="text"
                  value={job.backlogs}
                  onChange={(e) =>
                    handleChange('backlogs', e.target.value)
                  }
                  className={inputClass}
                  placeholder="No active backlogs"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Experience
                </label>

                <input
                  type="text"
                  value={job.experience}
                  onChange={(e) =>
                    handleChange('experience', e.target.value)
                  }
                  className={inputClass}
                  placeholder="0-2 Years"
                />
              </div>

            </div>
          </section>

          {/* Application Details */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-slate-800">
              Application Details
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>
                  Application Deadline *
                </label>

                <input
                  type="date"
                  min={getTodayDate()}
                  value={job.deadline}
                  onChange={(e) =>
                    handleChange('deadline', e.target.value)
                  }
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Job Visibility
                </label>

                <select
                  value={job.visibility}
                  onChange={(e) =>
                    handleChange('visibility', e.target.value)
                  }
                  className={inputClass}
                >
                  <option value="Public">Public</option>
                  <option value="Restricted">Restricted</option>
                </select>
              </div>

              {job.visibility === 'Restricted' && (
                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Target Colleges *
                  </label>

                  <textarea
                    rows={3}
                    value={job.targetColleges}
                    onChange={(e) =>
                      handleChange('targetColleges', e.target.value)
                    }
                    className={inputClass}
                    placeholder="Enter college names separated by commas"
                    required
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Recruitment Stages
                </label>

                <input
                  type="text"
                  value={job.recruitmentStages}
                  onChange={(e) =>
                    handleChange('recruitmentStages', e.target.value)
                  }
                  className={inputClass}
                  placeholder="Aptitude, Technical Interview, HR Interview"
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Contact Information
                </label>

                <textarea
                  rows={2}
                  value={job.contactInformation}
                  onChange={(e) =>
                    handleChange('contactInformation', e.target.value)
                  }
                  className={inputClass}
                  placeholder="Enter recruiter email or contact details"
                />
              </div>

            </div>
          </section>

          {/* Error Message */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {/* Form Actions */}
          <div className="flex flex-wrap justify-end gap-4 rounded-xl border border-slate-200 bg-white p-5">

            <button
              type="button"
              onClick={() => navigate('/jobs/list')}
              className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Save Changes
            </button>

          </div>

        </form>
      </div>
    </div>
  )
}

export default EditJob
