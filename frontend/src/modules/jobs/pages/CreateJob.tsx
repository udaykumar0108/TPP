
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

type JobStatus = 'DRAFT' | 'OPEN'

const API_BASE_URL = 'http://localhost:8000/api/jobs'

// Temporary IDs until authentication is integrated.
const TEMP_COMPANY_ID = 1
const TEMP_RECRUITER_ID = 1

const initialFormData = {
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
  recruitmentStages: '',
  contactInformation: '',
}

function getTodayDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

type BackendJob = {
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
  created_at: string
  updated_at: string
  company_id: number
  recruiter_id: number
}

type JobRecord = typeof initialFormData & {
  id: string
  status: JobStatus
  createdDate: string
  publishedDate?: string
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

function CreateJob() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState(initialFormData)
  const [showPreview, setShowPreview] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }))
  }

  const validateBackendFields = () => {
    if (
      !formData.title.trim() ||
      !formData.description.trim() ||
      !formData.employmentType ||
      !formData.workMode ||
      !formData.location.trim() ||
      !formData.deadline
    ) {
      alert(
        'Please enter Job Title, Description, Employment Type, Work Mode, Location and Application Deadline.'
      )
      return false
    }

    if (formData.title.trim().length < 2) {
      alert('Job Title must contain at least 2 characters.')
      return false
    }

    if (formData.description.trim().length < 10) {
      alert('Job Description must contain at least 10 characters.')
      return false
    }

    if (formData.employmentType.trim().length < 2) {
      alert('Please select a valid Employment Type.')
      return false
    }

    if (formData.workMode.trim().length < 2) {
      alert('Please select a valid Work Mode.')
      return false
    }

    if (formData.location.trim().length < 2) {
      alert('Location must contain at least 2 characters.')
      return false
    }

    if (formData.deadline < getTodayDate()) {
      alert('Application deadline cannot be in the past.')
      return false
    }

    if (
      formData.salary.trim() &&
      (!Number.isFinite(Number(formData.salary)) ||
        Number(formData.salary) < 0)
    ) {
      alert('Please enter a valid salary amount.')
      return false
    }

    if (
      formData.cgpa.trim() &&
      (!Number.isFinite(Number(formData.cgpa)) ||
        Number(formData.cgpa) < 0 ||
        Number(formData.cgpa) > 10)
    ) {
      alert('Please enter a valid CGPA between 0 and 10.')
      return false
    }

    return true
  }

  const validateForm = () => {
    if (
      !formData.companyName.trim() ||
      !formData.title.trim() ||
      !formData.description.trim() ||
      !formData.employmentType ||
      !formData.workMode ||
      !formData.location.trim() ||
      !formData.graduationYears.trim() ||
      !formData.deadline ||
      (formData.visibility === 'Restricted' &&
        !formData.targetColleges.trim())
    ) {
      alert('Please fill all required fields.')
      return false
    }

    return validateBackendFields()
  }

  // Convert frontend form data into the FastAPI request format.
  const buildApiPayload = () => {
    const salary = formData.salary.trim()
      ? Number(formData.salary)
      : null

    return {
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category || null,
      employment_type: formData.employmentType,
      work_mode: formData.workMode,
      location: formData.location.trim(),

      required_skills: formData.skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),

      // Company details
      company_name: formData.companyName.trim(),

      // Eligibility criteria
      degree: formData.degree.trim() || null,

      branches: formData.branches
        .split(',')
        .map((branch) => branch.trim())
        .filter(Boolean),

      graduation_years: formData.graduationYears
        .split(',')
        .map((year) => year.trim())
        .filter(Boolean),

      cgpa: formData.cgpa.trim()
        ? Number(formData.cgpa)
        : null,

      backlogs: formData.backlogs || null,
      experience: formData.experience || null,

      target_colleges: formData.targetColleges
        .split(',')
        .map((college) => college.trim())
        .filter(Boolean),

      visibility: formData.visibility,

      // Salary details
      salary_min: salary,
      salary_max: salary,
      currency: formData.currency || null,

      // Application details
      application_deadline: `${formData.deadline}T23:59:59+05:30`,

      // Temporary IDs until authentication is integrated.
      company_id: TEMP_COMPANY_ID,
      recruiter_id: TEMP_RECRUITER_ID,
    }
  }

  // Create a job as DRAFT in PostgreSQL.
  const createJobInBackend = async (): Promise<BackendJob> => {
    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildApiPayload()),
    })

    return await readApiResponse(response)
  }

  // Publish an existing DRAFT job.
  const publishJobInBackend = async (
    jobId: number
  ): Promise<BackendJob> => {
    const response = await fetch(`${API_BASE_URL}/${jobId}/publish`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    return await readApiResponse(response)
  }

  // Convert backend response into the confirmation page format.
  const mapBackendJob = (
    backendJob: BackendJob,
    status: JobStatus
  ): JobRecord => ({
    ...initialFormData,
    ...formData,

    id: String(backendJob.id),

    // Company details from backend
    companyName: backendJob.company_name || '',

    title: backendJob.title,
    description: backendJob.description,
    category: backendJob.category || '',
    employmentType: backendJob.employment_type,
    workMode: backendJob.work_mode,
    location: backendJob.location,

    skills: backendJob.required_skills?.join(', ') || '',

    // Eligibility criteria
    degree: backendJob.degree || '',
    branches: backendJob.branches?.join(', ') || '',
    graduationYears: backendJob.graduation_years?.join(', ') || '',

    cgpa:
      backendJob.cgpa != null
        ? String(backendJob.cgpa)
        : '',

    backlogs: backendJob.backlogs || '',
    experience: backendJob.experience || '',

    targetColleges:
      backendJob.target_colleges?.join(', ') || '',

    visibility: backendJob.visibility || 'Public',

    // Salary details
    salary:
      backendJob.salary_min != null
        ? String(backendJob.salary_min)
        : '',

    currency: backendJob.currency || 'INR',
    status,
    createdDate: backendJob.created_at,

    ...(status === 'OPEN' && {
      publishedDate: new Date().toISOString(),
    }),
  })

  // Save as DRAFT.
  const handleSaveDraft = async () => {
    if (!formData.companyName.trim()) {
      alert('Please enter Company Name before saving.')
      return
    }

    if (!validateBackendFields()) return

    try {
      setIsSaving(true)

      const createdJob = await createJobInBackend()

      alert(`Job saved as Draft successfully! Job ID: ${createdJob.id}`)
      navigate('/jobs/list')
    } catch (error) {
      console.error('Unable to save draft:', error)

      alert(
        error instanceof Error
          ? `Unable to save draft: ${error.message}`
          : 'Unable to save draft. Please try again.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  // Create DRAFT first, then publish it.
  const publishCurrentJob = async () => {
    if (!validateForm()) return

    try {
      setIsSaving(true)

      const createdJob = await createJobInBackend()

      const publishedJob = await publishJobInBackend(createdJob.id)

      const jobForConfirmation = mapBackendJob(
        publishedJob,
        'OPEN'
      )

      setShowPreview(false)

      navigate('/jobs/publish-confirmation', {
        state: { job: jobForConfirmation },
      })
    } catch (error) {
      console.error('Unable to publish job:', error)

      alert(
        error instanceof Error
          ? `Unable to publish job: ${error.message}`
          : 'Unable to publish job. Please try again.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handlePublish = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()
    await publishCurrentJob()
  }

  const handlePreview = () => {
    if (!validateForm()) return
    setShowPreview(true)
  }

  const resetForm = () => {
    setFormData(initialFormData)
    setShowPreview(false)
  }

  const inputClass =
    'mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100'

  const labelClass = 'text-sm font-semibold text-slate-700'

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-6">
      <div className="mx-auto max-w-4xl">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">
            Create New Job
          </h1>
          <p className="mt-2 text-slate-500">
            Add job details and publish an opportunity for students.
          </p>
        </div>

        <form
          onSubmit={handlePublish}
          className="space-y-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          {/* Basic Job Information */}
          <section>
            <h2 className="mb-5 text-xl font-bold text-slate-800">
              Basic Job Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              <div className="md:col-span-2">
                <label className={labelClass}>Company Name *</label>
                <input
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. ABC Technologies Pvt. Ltd."
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Job Title *</label>
                <input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. Python Developer"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Job Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className={inputClass}
                  rows={5}
                  placeholder="Describe the job responsibilities..."
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Job Category</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select Category</option>
                  <option value="IT">Information Technology</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Management">Management</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Employment Type *</label>
                <select
                  name="employmentType"
                  value={formData.employmentType}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select Type</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Work Mode *</label>
                <select
                  name="workMode"
                  value={formData.workMode}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select Work Mode</option>
                  <option value="On-site">On-site</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Location *</label>
                <input
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. Hyderabad"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Job Visibility *</label>
                <select
                  name="visibility"
                  value={formData.visibility}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="Public">
                    Public - All eligible students
                  </option>
                  <option value="Restricted">
                    Restricted - Selected colleges only
                  </option>
                </select>

                <p className="mt-1 text-xs text-slate-500">
                  Choose whether this job is available to all eligible
                  students or selected colleges.
                </p>
              </div>
            </div>
          </section>

          <hr />

          {/* Salary and Skills */}
          <section>
            <h2 className="mb-5 text-xl font-bold text-slate-800">
              Salary and Skills
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Salary</label>
                <input
                  type="number"
                  name="salary"
                  value={formData.salary}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Annual salary"
                  min="0"
                />
              </div>

              <div>
                <label className={labelClass}>Currency</label>
                <select
                  name="currency"
                  value={formData.currency}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Required Skills</label>
                <input
                  name="skills"
                  value={formData.skills}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Python, Django, React, SQL"
                />
              </div>
            </div>
          </section>

          <hr />

          {/* Eligibility Criteria */}
          <section>
            <h2 className="mb-5 text-xl font-bold text-slate-800">
              Eligibility Criteria
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Degree</label>
                <input
                  name="degree"
                  value={formData.degree}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. B.Tech"
                />
              </div>

              <div>
                <label className={labelClass}>Eligible Branches</label>
                <input
                  name="branches"
                  value={formData.branches}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="CSE, ECE, EEE"
                />
              </div>

              <div>
                <label className={labelClass}>Graduation Years *</label>
                <input
                  name="graduationYears"
                  value={formData.graduationYears}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="2025, 2026, 2027"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Minimum CGPA</label>
                <input
                  type="number"
                  name="cgpa"
                  value={formData.cgpa}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. 7.0"
                  min="0"
                  max="10"
                  step="0.01"
                />
              </div>

              <div>
                <label className={labelClass}>Backlog Criteria</label>
                <select
                  name="backlogs"
                  value={formData.backlogs}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select Criteria</option>
                  <option value="No active backlogs">
                    No active backlogs
                  </option>
                  <option value="Allowed">Backlogs allowed</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Experience</label>
                <input
                  name="experience"
                  value={formData.experience}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. 0-2 years"
                />
              </div>
            </div>
          </section>

          <hr />

          {/* Application Details */}
          <section>
            <h2 className="mb-5 text-xl font-bold text-slate-800">
              Application Details
            </h2>

            <div className="grid gap-5">
              <div>
                <label className={labelClass}>
                  Application Deadline *
                </label>
                <input
                  type="date"
                  name="deadline"
                  value={formData.deadline}
                  onChange={handleChange}
                  className={inputClass}
                  min={getTodayDate()}
                  required
                />
              </div>

              {formData.visibility === 'Restricted' && (
                <div>
                  <label className={labelClass}>Target Colleges *</label>
                  <input
                    name="targetColleges"
                    value={formData.targetColleges}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="Enter target college names"
                    required
                  />
                </div>
              )}

              {formData.visibility === 'Public' && (
                <div>
                  <label className={labelClass}>Target Colleges</label>
                  <p className="mt-2 text-sm text-slate-500">
                    Not required for public jobs. All eligible students can
                    discover this job.
                  </p>
                </div>
              )}

              <div>
                <label className={labelClass}>Recruitment Stages</label>
                <textarea
                  name="recruitmentStages"
                  value={formData.recruitmentStages}
                  onChange={handleChange}
                  className={inputClass}
                  rows={3}
                  placeholder="e.g. Aptitude Test, Technical Interview, HR Interview"
                />
              </div>

              <div>
                <label className={labelClass}>Contact Information</label>
                <textarea
                  name="contactInformation"
                  value={formData.contactInformation}
                  onChange={handleChange}
                  className={inputClass}
                  rows={3}
                  placeholder="Enter HR contact name, email or phone number"
                />
              </div>
            </div>
          </section>

          {/* Form Actions */}
          <div className="flex flex-wrap justify-end gap-3 border-t pt-6">
            <button
              type="button"
              onClick={resetForm}
              disabled={isSaving}
              className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
            >
              Reset
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSaving}
              className="rounded-lg border border-purple-300 px-5 py-3 font-semibold text-purple-700 hover:bg-purple-50 disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : 'Save Draft'}
            </button>

            <button
              type="button"
              onClick={handlePreview}
              disabled={isSaving}
              className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Preview Job
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? 'Publishing...' : 'Publish Job'}
            </button>
          </div>
        </form>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">
                Job Preview
              </h2>

              <button
                type="button"
                onClick={() => setShowPreview(false)}
                disabled={isSaving}
                className="rounded-lg px-3 py-1 text-2xl text-slate-500 hover:bg-slate-100"
                aria-label="Close preview"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-purple-800">
                  {formData.title}
                </h3>
                <p className="font-medium text-slate-600">
                  {formData.companyName}
                </p>
                <p className="text-slate-500">
                  {formData.category || 'Category not specified'}
                </p>
              </div>

              <div className="grid gap-3 rounded-xl bg-purple-50 p-4 sm:grid-cols-2">
                <p><strong>Employment:</strong> {formData.employmentType}</p>
                <p><strong>Work Mode:</strong> {formData.workMode}</p>
                <p><strong>Location:</strong> {formData.location}</p>
                <p>
                  <strong>Salary:</strong>{' '}
                  {formData.salary
                    ? `${formData.currency} ${formData.salary}`
                    : 'Not disclosed'}
                </p>
                <p><strong>Visibility:</strong> {formData.visibility}</p>
                <p><strong>Deadline:</strong> {formData.deadline}</p>
              </div>

              <div>
                <h3 className="font-bold text-slate-800">Description</h3>
                <p className="mt-1 whitespace-pre-wrap text-slate-600">
                  {formData.description}
                </p>
              </div>

              <div>
                <h3 className="font-bold text-slate-800">Required Skills</h3>
                <p className="mt-1 text-slate-600">
                  {formData.skills || 'Not specified'}
                </p>
              </div>

              <div>
                <h3 className="font-bold text-slate-800">Eligibility</h3>
                <p className="mt-1 text-slate-600">
                  Degree: {formData.degree || 'Not specified'}
                </p>
                <p className="text-slate-600">
                  Branches: {formData.branches || 'Not specified'}
                </p>
                <p className="text-slate-600">
                  Graduation Years: {formData.graduationYears}
                </p>
                <p className="text-slate-600">
                  Minimum CGPA: {formData.cgpa || 'Not specified'}
                </p>
                <p className="text-slate-600">
                  Backlogs: {formData.backlogs || 'Not specified'}
                </p>
                <p className="text-slate-600">
                  Experience: {formData.experience || 'Not specified'}
                </p>
              </div>

              {formData.visibility === 'Restricted' && (
                <div>
                  <h3 className="font-bold text-slate-800">Target Colleges</h3>
                  <p className="text-slate-600">{formData.targetColleges}</p>
                </div>
              )}

              <div>
                <h3 className="font-bold text-slate-800">Recruitment Stages</h3>
                <p className="whitespace-pre-wrap text-slate-600">
                  {formData.recruitmentStages || 'Not specified'}
                </p>
              </div>

              <div>
                <h3 className="font-bold text-slate-800">Contact Information</h3>
                <p className="whitespace-pre-wrap text-slate-600">
                  {formData.contactInformation || 'Not specified'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t pt-5">
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                disabled={isSaving}
                className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Back to Edit
              </button>

              <button
                type="button"
                onClick={publishCurrentJob}
                disabled={isSaving}
                className="rounded-lg bg-purple-700 px-5 py-3 font-semibold text-white hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? 'Publishing...' : 'Confirm Publish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CreateJob
