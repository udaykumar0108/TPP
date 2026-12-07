
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

type JobStatus = 'DRAFT' | 'OPEN'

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

function CreateJob() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState(initialFormData)
  const [showPreview, setShowPreview] = useState(false)

  type JobRecord = typeof initialFormData & {
    id: string
    status: JobStatus
    createdDate: string
    publishedDate?: string
  }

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

    if (formData.deadline < getTodayDate()) {
      alert('Application deadline cannot be in the past.')
      return false
    }

    return true
  }

  const saveJob = (status: JobStatus) => {
    try {
      const existingJobs: JobRecord[] = JSON.parse(
        localStorage.getItem('tpp_jobs') || '[]'
      )

      const newJob: JobRecord = {
        ...formData,
        id: crypto.randomUUID(),
        status,
        createdDate: new Date().toISOString(),
        ...(status === 'OPEN' && {
          publishedDate: new Date().toISOString(),
        }),
      }

      localStorage.setItem(
        'tpp_jobs',
        JSON.stringify([...existingJobs, newJob])
      )

      return newJob
    } catch (error) {
      console.error('Unable to save job:', error)
      alert('Unable to save job. Please try again.')
      return null
    }
  }

  const handleSaveDraft = () => {
    if (!formData.companyName.trim() || !formData.title.trim()) {
      alert('Please enter Company Name and Job Title before saving.')
      return
    }

    const newJob = saveJob('DRAFT')

    if (newJob) {
      alert('Job saved as Draft successfully!')
      navigate('/jobs/list')
    }
  }

  const handlePublish = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!validateForm()) return

    const newJob = saveJob('OPEN')

    if (newJob) {
      navigate('/jobs/publish-confirmation', {
        state: { job: newJob },
      })
    }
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
              className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Reset
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              className="rounded-lg border border-purple-300 px-5 py-3 font-semibold text-purple-700 hover:bg-purple-50"
            >
              Save Draft
            </button>

            <button
              type="button"
              onClick={handlePreview}
              className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Preview Job
            </button>

            <button
              type="submit"
              className="rounded-lg bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800"
            >
              Publish Job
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
                className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50"
              >
                Back to Edit
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!validateForm()) return

                  const newJob = saveJob('OPEN')

                  if (newJob) {
                    navigate('/jobs/publish-confirmation', {
                      state: { job: newJob },
                    })
                  }
                }}
                className="rounded-lg bg-purple-700 px-5 py-3 font-semibold text-white hover:bg-purple-800"
              >
                Confirm Publish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CreateJob
