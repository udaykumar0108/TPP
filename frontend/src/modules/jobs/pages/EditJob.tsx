
import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const API_BASE_URL = 'http://localhost:8000/api/jobs'

type ApiJob = {
  id: number
  company_name: string | null
  title: string
  description: string
  category: string | null
  employment_type: string
  work_mode: string
  location: string
  required_skills: string[]
  degree: string | null
  branches: string[] | null
  graduation_years: string[] | null
  cgpa: number | string | null
  backlogs: string | null
  experience: string | null
  target_colleges: string[] | null
  visibility: string
  salary_min: number | string | null
  salary_max: number | string | null
  currency: string | null
  application_deadline: string
  status: string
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
}

type NavigationState = {
  jobId?: number | string
  job?: { id?: number | string }
}

const initialFormData: JobForm = {
  companyName: '',
  title: '',
  description: '',
  category: '',
  employmentType: '',
  workMode: '',
  location: '',
  salary: '',
  currency: 'INR',
  skills: '',
  degree: '',
  branches: '',
  graduationYears: '',
  cgpa: '',
  backlogs: '',
  experience: '',
  deadline: '',
  targetColleges: '',
  visibility: 'Public',
}

function toField(value: unknown): string {
  if (value === null || value === undefined) return ''

  if (Array.isArray(value)) {
    return value.join(', ')
  }

  return String(value)
}

function getTodayDate(): string {
  const today = new Date()

  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getDateValue(value: string): string {
  if (!value) return ''

  // Backend returns an ISO date/time.
  // Taking the date portion avoids timezone date shifts.
  return value.slice(0, 10)
}

function mapApiJobToForm(data: ApiJob): JobForm {
  return {
    companyName: toField(data.company_name),
    title: toField(data.title),
    description: toField(data.description),
    category: toField(data.category),
    employmentType: toField(data.employment_type),
    workMode: toField(data.work_mode),
    location: toField(data.location),

    // CreateJob stores the same salary in min and max.
    salary:
      data.salary_min !== null
        ? String(data.salary_min)
        : data.salary_max !== null
          ? String(data.salary_max)
          : '',

    currency: toField(data.currency) || 'INR',
    skills: toField(data.required_skills),
    degree: toField(data.degree),
    branches: toField(data.branches),
    graduationYears: toField(data.graduation_years),
    cgpa: toField(data.cgpa),
    backlogs: toField(data.backlogs),
    experience: toField(data.experience),
    deadline: getDateValue(data.application_deadline),
    targetColleges: toField(data.target_colleges),
    visibility: toField(data.visibility) || 'Public',
  }
}

async function readApiResponse(response: Response) {
  const responseText = await response.text()

  let data: any = null

  try {
    data = responseText ? JSON.parse(responseText) : null
  } catch {
    data = responseText
  }

  if (!response.ok) {
    const detail = data?.detail

    const message = Array.isArray(detail)
      ? detail.map((item: any) => item.msg).join(', ')
      : typeof detail === 'string'
        ? detail
        : 'Something went wrong while communicating with the server.'

    throw new Error(message)
  }

  return data
}

function EditJob() {
  const navigate = useNavigate()
  const location = useLocation()

  const navigationState =
    location.state as NavigationState | null

  const jobId =
    navigationState?.jobId || navigationState?.job?.id

  const [job, setJob] = useState<JobForm>(initialFormData)
  const [loading, setLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  // FETCH EXISTING JOB FROM POSTGRESQL
  useEffect(() => {
    if (!jobId) {
      setError('No job selected. Please select a job from the Job List.')
      setLoading(false)
      return
    }

    const fetchJob = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(
          `${API_BASE_URL}/dashboard/${jobId}`
        )

        const data = await readApiResponse(response)

        const backendJob = data as ApiJob

        setJob(mapApiJobToForm(backendJob))
      } catch (err) {
        console.error('Unable to fetch job:', err)

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load job details.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchJob()
  }, [jobId])

  // HANDLE FORM INPUTS
  const handleChange = (
    field: keyof JobForm,
    value: string
  ) => {
    setJob((previous) => ({
      ...previous,
      [field]: value,
    }))

    setError('')
  }

  // VALIDATE FORM
  const validateForm = (): boolean => {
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
      return false
    }

    if (job.title.trim().length < 2) {
      setError('Job title must contain at least 2 characters.')
      return false
    }

    if (job.description.trim().length < 10) {
      setError('Job description must contain at least 10 characters.')
      return false
    }

    if (job.deadline < getTodayDate()) {
      setError('Application deadline cannot be in the past.')
      return false
    }

    if (
      job.salary.trim() &&
      (!Number.isFinite(Number(job.salary)) ||
        Number(job.salary) < 0)
    ) {
      setError('Please enter a valid salary amount.')
      return false
    }

    if (
      job.cgpa.trim() &&
      (!Number.isFinite(Number(job.cgpa)) ||
        Number(job.cgpa) < 0 ||
        Number(job.cgpa) > 10)
    ) {
      setError('Please enter a valid CGPA between 0 and 10.')
      return false
    }

    if (
      job.visibility === 'Restricted' &&
      !job.targetColleges.trim()
    ) {
      setError('Please enter target colleges for restricted jobs.')
      return false
    }

    return true
  }

  // CONVERT FORM DATA INTO BACKEND FORMAT
  const buildApiPayload = () => {
    const salary = job.salary.trim()
      ? Number(job.salary)
      : null

    return {
      company_name: job.companyName.trim(),
      title: job.title.trim(),
      description: job.description.trim(),
      category: job.category || null,
      employment_type: job.employmentType,
      work_mode: job.workMode,
      location: job.location.trim(),

      required_skills: job.skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),

      degree: job.degree.trim() || null,

      branches: job.branches
        .split(',')
        .map((branch) => branch.trim())
        .filter(Boolean),

      graduation_years: job.graduationYears
        .split(',')
        .map((year) => year.trim())
        .filter(Boolean),

      cgpa: job.cgpa.trim()
        ? Number(job.cgpa)
        : null,

      backlogs: job.backlogs || null,
      experience: job.experience || null,

      target_colleges: job.targetColleges
        .split(',')
        .map((college) => college.trim())
        .filter(Boolean),

      visibility: job.visibility,

      salary_min: salary,
      salary_max: salary,
      currency: job.currency || 'INR',

      application_deadline:
        `${job.deadline}T23:59:59+05:30`,
    }
  }

  // UPDATE JOB IN POSTGRESQL
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    if (!jobId || !validateForm()) return

    try {
      setIsSaving(true)
      setError('')

      const response = await fetch(
        `${API_BASE_URL}/${jobId}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(buildApiPayload()),
        }
      )

      await readApiResponse(response)

      alert('Job updated successfully!')

      navigate('/jobs/details', {
        state: { jobId },
      })
    } catch (err) {
      console.error('Unable to update job:', err)

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update job. Please try again.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const inputClass =
    'mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

  const labelClass =
    'block text-sm font-semibold text-slate-700'

  // LOADING STATE
  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50">
        <p className="text-lg font-semibold text-slate-600">
          Loading job details...
        </p>
      </div>
    )
  }

  // ERROR / JOB NOT FOUND
  if (error && !jobId) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800">
            Job Not Found
          </h1>

          <p className="mt-3 text-slate-500">{error}</p>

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

  if (error && !job.title) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800">
            Unable to Load Job
          </h1>

          <p className="mt-3 text-slate-500">{error}</p>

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

        {/* HEADER */}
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

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* BASIC INFORMATION */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-slate-800">
              Basic Information
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>Company Name *</label>
                <input
                  value={job.companyName}
                  onChange={(e) => handleChange('companyName', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Job Title *</label>
                <input
                  value={job.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Job Category</label>
                <select
                  value={job.category}
                  onChange={(e) => handleChange('category', e.target.value)}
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
                <label className={labelClass}>Employment Type *</label>
                <select
                  value={job.employmentType}
                  onChange={(e) => handleChange('employmentType', e.target.value)}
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
                <label className={labelClass}>Work Mode *</label>
                <select
                  value={job.workMode}
                  onChange={(e) => handleChange('workMode', e.target.value)}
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
                <label className={labelClass}>Location *</label>
                <input
                  value={job.location}
                  onChange={(e) => handleChange('location', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
            </div>

            <div className="mt-5">
              <label className={labelClass}>Job Description *</label>
              <textarea
                rows={5}
                value={job.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className={inputClass}
                required
              />
            </div>
          </section>

          {/* SALARY AND SKILLS */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-slate-800">
              Salary and Skills
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Salary</label>
                <input
                  type="number"
                  min="0"
                  value={job.salary}
                  onChange={(e) => handleChange('salary', e.target.value)}
                  className={inputClass}
                  placeholder="Enter salary"
                />
              </div>

              <div>
                <label className={labelClass}>Currency</label>
                <select
                  value={job.currency}
                  onChange={(e) => handleChange('currency', e.target.value)}
                  className={inputClass}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Required Skills</label>
                <input
                  value={job.skills}
                  onChange={(e) => handleChange('skills', e.target.value)}
                  className={inputClass}
                  placeholder="Python, Django, SQL"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Separate multiple skills with commas.
                </p>
              </div>
            </div>
          </section>

          {/* ELIGIBILITY */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-slate-800">
              Eligibility Criteria
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Eligible Degree</label>
                <input
                  value={job.degree}
                  onChange={(e) => handleChange('degree', e.target.value)}
                  className={inputClass}
                  placeholder="B.Tech, B.E, MCA"
                />
              </div>

              <div>
                <label className={labelClass}>Eligible Branches</label>
                <input
                  value={job.branches}
                  onChange={(e) => handleChange('branches', e.target.value)}
                  className={inputClass}
                  placeholder="CSE, IT, ECE"
                />
              </div>

              <div>
                <label className={labelClass}>Graduation Years *</label>
                <input
                  value={job.graduationYears}
                  onChange={(e) => handleChange('graduationYears', e.target.value)}
                  className={inputClass}
                  placeholder="2025, 2026"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Minimum CGPA</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.01"
                  value={job.cgpa}
                  onChange={(e) => handleChange('cgpa', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Backlog Criteria</label>
                <input
                  value={job.backlogs}
                  onChange={(e) => handleChange('backlogs', e.target.value)}
                  className={inputClass}
                  placeholder="No active backlogs"
                />
              </div>

              <div>
                <label className={labelClass}>Experience</label>
                <input
                  value={job.experience}
                  onChange={(e) => handleChange('experience', e.target.value)}
                  className={inputClass}
                  placeholder="0-2 Years"
                />
              </div>
            </div>
          </section>

          {/* APPLICATION DETAILS */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-slate-800">
              Application Details
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Application Deadline *</label>
                <input
                  type="date"
                  min={getTodayDate()}
                  value={job.deadline}
                  onChange={(e) => handleChange('deadline', e.target.value)}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Job Visibility</label>
                <select
                  value={job.visibility}
                  onChange={(e) => handleChange('visibility', e.target.value)}
                  className={inputClass}
                >
                  <option value="Public">Public</option>
                  <option value="Restricted">Restricted</option>
                </select>
              </div>

              {job.visibility === 'Restricted' && (
                <div className="sm:col-span-2">
                  <label className={labelClass}>Target Colleges *</label>
                  <textarea
                    rows={3}
                    value={job.targetColleges}
                    onChange={(e) => handleChange('targetColleges', e.target.value)}
                    className={inputClass}
                    placeholder="Enter college names separated by commas"
                    required
                  />
                </div>
              )}
            </div>
          </section>

          {/* BACKEND SUPPORT NOTE */}
          <p className="text-sm text-slate-500">
            Recruitment stages and contact information are not included here
            because the current job API payload does not support saving those fields.
          </p>

          {/* ERROR */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {/* ACTIONS */}
          <div className="flex flex-wrap justify-end gap-4 rounded-xl border border-slate-200 bg-white p-5">
            <button
              type="button"
              onClick={() =>
                navigate('/jobs/details', {
                  state: { jobId },
                })
              }
              disabled={isSaving}
              className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}

export default EditJob
