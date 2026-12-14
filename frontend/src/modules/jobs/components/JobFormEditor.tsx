import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../../auth/useAuth'
import {
  listVerifiedColleges,
  type OrganizationCollege,
} from '../../../services/connectionsApi'
import {
  splitJobCsv,
  type ExperienceLevel,
  type JobRecord,
  type JobWritePayload,
  type RecruitmentType,
  type WorkMode,
} from '../../../services/jobsApi'

export type JobFormState = {
  title: string
  company: string
  category: string
  jobType: string
  workMode: '' | WorkMode
  location: string
  salary: string
  salaryCurrency: string
  requiredSkills: string
  degree: string
  requiredBranches: string
  graduationYears: string
  minCgpa: string
  maxBacklogs: string
  experienceLevel: ExperienceLevel
  minExperienceYears: string
  maxExperienceYears: string
  deadline: string
  visibility: 'Public' | 'Restricted'
  targetCollegeIds: number[]
  recruitmentType: RecruitmentType
  isWalkIn: boolean
  applicationUrl: string
  recruitmentStages: string
  contactInformation: string
  eligibility: string
  description: string
}

export function jobRecordToFormState(job: JobRecord): JobFormState {
  return {
    title: job.title,
    company: job.company,
    category: job.category ?? '',
    jobType: job.jobType ?? '',
    workMode: job.workMode ?? '',
    location: job.location ?? '',
    salary: job.salary ?? '',
    salaryCurrency: job.salaryCurrency ?? 'INR',
    requiredSkills: job.requiredSkills.join(', '),
    degree: job.degree ?? '',
    requiredBranches: job.requiredBranches.join(', '),
    graduationYears: job.graduationYears.join(', '),
    minCgpa: job.minCgpa !== null ? String(job.minCgpa) : '',
    maxBacklogs: job.maxBacklogs !== null ? String(job.maxBacklogs) : '',
    experienceLevel: job.experienceLevel,
    minExperienceYears:
      job.minExperienceYears !== null ? String(job.minExperienceYears) : '',
    maxExperienceYears:
      job.maxExperienceYears !== null ? String(job.maxExperienceYears) : '',
    deadline: job.deadline ?? '',
    visibility: job.targetCollegeIds.length > 0 ? 'Restricted' : 'Public',
    targetCollegeIds: job.targetCollegeIds,
    recruitmentType: job.recruitmentType,
    isWalkIn: job.isWalkIn,
    applicationUrl: job.applicationUrl ?? '',
    recruitmentStages: job.recruitmentStages.join(', '),
    contactInformation: job.contactInformation ?? '',
    eligibility: job.eligibility ?? '',
    description: job.description,
  }
}

export const EMPTY_JOB_FORM: JobFormState = {
  title: '',
  company: '',
  category: '',
  jobType: '',
  workMode: '',
  location: '',
  salary: '',
  salaryCurrency: 'INR',
  requiredSkills: '',
  degree: '',
  requiredBranches: '',
  graduationYears: '',
  minCgpa: '',
  maxBacklogs: '',
  experienceLevel: 'Any',
  minExperienceYears: '',
  maxExperienceYears: '',
  deadline: '',
  visibility: 'Public',
  targetCollegeIds: [],
  recruitmentType: 'Both',
  isWalkIn: false,
  applicationUrl: '',
  recruitmentStages: '',
  contactInformation: '',
  eligibility: '',
  description: '',
}

const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Internship',
  'Contract',
  'Graduate Trainee',
  'Apprenticeship',
  'Other',
]

const inputClass =
  'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20'

export function JobFormEditor({
  heading,
  subheading,
  initialState,
  currentStatus,
  submitting,
  error,
  onCancel,
  onSubmit,
}: {
  heading: string
  subheading: string
  initialState: JobFormState
  currentStatus?: JobRecord['status']
  submitting: boolean
  error: string
  onCancel: () => void
  onSubmit: (payload: JobWritePayload, intent: 'Draft' | 'Active') => void
}) {
  const { user } = useAuth()
  const [form, setForm] = useState<JobFormState>(initialState)
  const [colleges, setColleges] = useState<OrganizationCollege[]>([])
  const [validationError, setValidationError] = useState('')
  const [showPreview, setShowPreview] = useState(false)

  useEffect(() => {
    let active = true
    listVerifiedColleges()
      .then((items) => {
        if (active) setColleges(items)
      })
      .catch(() => {
        // Verified colleges list is optional for public jobs.
      })
    return () => {
      active = false
    }
  }, [])

  const updateField = <K extends keyof JobFormState>(key: K, value: JobFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const toggleCollege = (collegeId: number) => {
    setForm((current) => ({
      ...current,
      targetCollegeIds: current.targetCollegeIds.includes(collegeId)
        ? current.targetCollegeIds.filter((id) => id !== collegeId)
        : [...current.targetCollegeIds, collegeId],
    }))
  }

  const buildPayload = (status: 'Draft' | 'Active'): JobWritePayload | null => {
    setValidationError('')
    if (!form.title.trim() || !form.company.trim() || !form.description.trim()) {
      setValidationError('Job Title, Company, and Job Description are required.')
      return null
    }
    if (status === 'Active') {
      const missing: string[] = []
      if (!form.jobType) missing.push('Employment Type')
      if (!form.workMode) missing.push('Work Mode')
      if (!form.location.trim()) missing.push('Location')
      if (splitJobCsv(form.graduationYears).length === 0) missing.push('Graduation Years')
      if (!form.deadline) missing.push('Application Deadline')
      if (form.visibility === 'Restricted' && form.targetCollegeIds.length === 0) {
        missing.push('at least one Target College')
      }
      if (missing.length > 0) {
        setValidationError(`Publishing requires ${missing.join(', ')}.`)
        return null
      }
    }

    return {
      title: form.title.trim(),
      company: form.company.trim(),
      category: form.category.trim() || null,
      jobType: form.jobType || null,
      workMode: form.workMode || null,
      location: form.location.trim() || null,
      salary: form.salary.trim() || null,
      salaryCurrency: form.salaryCurrency.trim().toUpperCase() || null,
      requiredSkills: splitJobCsv(form.requiredSkills),
      degree: form.degree.trim() || null,
      requiredBranches: splitJobCsv(form.requiredBranches),
      graduationYears: splitJobCsv(form.graduationYears),
      minCgpa: form.minCgpa.trim() ? Number(form.minCgpa) : null,
      maxBacklogs: form.maxBacklogs.trim() ? Number(form.maxBacklogs) : null,
      experienceLevel: form.experienceLevel,
      minExperienceYears: form.minExperienceYears.trim()
        ? Number(form.minExperienceYears)
        : null,
      maxExperienceYears: form.maxExperienceYears.trim()
        ? Number(form.maxExperienceYears)
        : null,
      deadline: form.deadline || null,
      targetCollegeIds:
        form.visibility === 'Restricted'
          ? user?.role === 'TPO' && user.collegeId
            ? [user.collegeId]
            : form.targetCollegeIds
          : [],
      recruitmentType: form.recruitmentType,
      isWalkIn: form.isWalkIn,
      applicationUrl: form.applicationUrl.trim() || null,
      recruitmentStages: splitJobCsv(form.recruitmentStages),
      contactInformation: form.contactInformation.trim() || null,
      eligibility: form.eligibility.trim() || null,
      description: form.description.trim(),
      status,
    }
  }

  const handleSubmit = (intent: 'Draft' | 'Active') => (event?: FormEvent) => {
    event?.preventDefault()
    const payload = buildPayload(intent)
    if (payload) onSubmit(payload, intent)
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{heading}</h1>
          <p className="mt-1 text-sm text-slate-600">{subheading}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Preview Job
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        </div>
      </header>

      {(validationError || error) && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {validationError || error}
        </p>
      )}

      <form
        onSubmit={handleSubmit(currentStatus === 'Active' ? 'Active' : 'Draft')}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-700">
            Job Title *
            <input
              type="text"
              required
              maxLength={150}
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g., Software Engineer"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Company Name *
            <input
              type="text"
              required
              maxLength={150}
              value={form.company}
              onChange={(e) => updateField('company', e.target.value)}
              placeholder="e.g., Acme Corp"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Job Category
            <input
              type="text"
              maxLength={100}
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
              placeholder="e.g., Software Development, Data Science"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Location *
            <input
              type="text"
              maxLength={150}
              value={form.location}
              onChange={(e) => updateField('location', e.target.value)}
              placeholder="e.g., Hyderabad, Bengaluru"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Employment Type *
            <select
              value={form.jobType}
              onChange={(e) => updateField('jobType', e.target.value)}
              className={inputClass}
            >
              <option value="">Select employment type</option>
              {EMPLOYMENT_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Work Mode *
            <select
              value={form.workMode}
              onChange={(e) => updateField('workMode', e.target.value as '' | WorkMode)}
              className={inputClass}
            >
              <option value="">Select work mode</option>
              <option value="On-site">On-site</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Remote">Remote</option>
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Salary / Compensation (optional)
            <input
              type="text"
              maxLength={100}
              value={form.salary}
              onChange={(e) => updateField('salary', e.target.value)}
              placeholder="e.g., 800000 or 8 LPA"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Currency (3-letter code)
            <input
              type="text"
              minLength={3}
              maxLength={3}
              value={form.salaryCurrency}
              onChange={(e) => updateField('salaryCurrency', e.target.value.toUpperCase())}
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Application Deadline *
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => updateField('deadline', e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Required Skills (comma separated)
            <input
              type="text"
              value={form.requiredSkills}
              onChange={(e) => updateField('requiredSkills', e.target.value)}
              placeholder="e.g., React, TypeScript, SQL"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Degree Eligibility
            <input
              type="text"
              maxLength={150}
              value={form.degree}
              onChange={(e) => updateField('degree', e.target.value)}
              placeholder="e.g., B.Tech / B.E., MCA"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Eligible Branches (comma separated)
            <input
              type="text"
              value={form.requiredBranches}
              onChange={(e) => updateField('requiredBranches', e.target.value)}
              placeholder="e.g., CSE, IT, ECE"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Graduation Years * (comma separated)
            <input
              type="text"
              value={form.graduationYears}
              onChange={(e) => updateField('graduationYears', e.target.value)}
              placeholder="e.g., 2026, 2027"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Minimum CGPA (optional)
            <input
              type="number"
              min="0"
              max="10"
              step="0.01"
              value={form.minCgpa}
              onChange={(e) => updateField('minCgpa', e.target.value)}
              placeholder="e.g., 7.0"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Maximum Backlogs (optional)
            <input
              type="number"
              min="0"
              step="1"
              value={form.maxBacklogs}
              onChange={(e) => updateField('maxBacklogs', e.target.value)}
              placeholder="e.g., 0"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Experience Level
            <select
              value={form.experienceLevel}
              onChange={(e) =>
                updateField('experienceLevel', e.target.value as ExperienceLevel)
              }
              className={inputClass}
            >
              <option value="Any">Any</option>
              <option value="Fresher">Fresher</option>
              <option value="Experienced">Experienced</option>
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Min Experience (Years, optional)
            <input
              type="number"
              min="0"
              step="0.1"
              value={form.minExperienceYears}
              onChange={(e) => updateField('minExperienceYears', e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Max Experience (Years, optional)
            <input
              type="number"
              min="0"
              step="0.1"
              value={form.maxExperienceYears}
              onChange={(e) => updateField('maxExperienceYears', e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Recruitment Type
            <select
              value={form.recruitmentType}
              onChange={(e) =>
                updateField('recruitmentType', e.target.value as RecruitmentType)
              }
              className={inputClass}
            >
              <option value="Both">Campus &amp; Off-campus</option>
              <option value="Campus">Campus</option>
              <option value="Off-campus">Off-campus</option>
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Visibility
            <select
              value={form.visibility}
              onChange={(e) =>
                updateField('visibility', e.target.value as 'Public' | 'Restricted')
              }
              className={inputClass}
            >
              <option value="Public">Public (All Eligible Colleges)</option>
              <option value="Restricted">Restricted to Target Colleges</option>
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Recruitment Stages (comma separated, optional)
            <input
              type="text"
              value={form.recruitmentStages}
              onChange={(e) => updateField('recruitmentStages', e.target.value)}
              placeholder="e.g., Aptitude Test, Technical Interview, HR Round"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Contact Information (optional)
            <input
              type="text"
              maxLength={255}
              value={form.contactInformation}
              onChange={(e) => updateField('contactInformation', e.target.value)}
              placeholder="e.g., hr@company.com / +91 9876543210"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            External Application URL (optional)
            <input
              type="url"
              maxLength={2048}
              value={form.applicationUrl}
              onChange={(e) => updateField('applicationUrl', e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </label>

          <label className="flex items-center gap-2 pt-7 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={form.isWalkIn}
              onChange={(e) => updateField('isWalkIn', e.target.checked)}
            />
            Walk-in Interview
          </label>
        </div>

        {form.visibility === 'Restricted' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-800">
              Target Colleges *
            </p>
            {user?.role === 'TPO' ? (
              <p className="mt-1 text-sm text-slate-600">
                Restricted to your assigned college.
              </p>
            ) : colleges.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">
                No verified colleges available yet.
              </p>
            ) : (
              <div className="mt-2 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                {colleges.map((college) => (
                  <label
                    key={college.id}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={form.targetCollegeIds.includes(college.id)}
                      onChange={() => toggleCollege(college.id)}
                    />
                    <span className="truncate">{college.collegeName}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        <label className="block text-sm font-semibold text-slate-700">
          Eligibility Notes (optional)
          <textarea
            rows={2}
            value={form.eligibility}
            onChange={(e) => updateField('eligibility', e.target.value)}
            placeholder="Any additional eligibility instructions..."
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Job Description *
          <textarea
            rows={5}
            required
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Describe responsibilities, expectations, and benefits..."
            className={inputClass}
          />
        </label>

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
          {(!currentStatus || currentStatus === 'Draft') && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit('Draft')()}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Draft'}
            </button>
          )}
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit('Active')()}
            className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting
              ? 'Saving...'
              : currentStatus === 'Active'
                ? 'Save Changes'
                : 'Publish Job'}
          </button>
        </div>
      </form>

      {showPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setShowPreview(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-preview-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="job-preview-title" className="text-xl font-bold text-slate-900">
                  {form.title || 'Untitled Job'}
                </h2>
                <p className="text-sm font-semibold text-blue-700">
                  {form.company || 'Company'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="rounded-lg border border-slate-300 px-3 py-1 text-sm"
              >
                Close
              </button>
            </div>
            <dl className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-slate-500">Location</dt>
                <dd>{form.location || 'Not set'}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500">Employment &amp; Mode</dt>
                <dd>{[form.jobType, form.workMode].filter(Boolean).join(' · ') || 'Not set'}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500">Salary</dt>
                <dd>{form.salary ? `${form.salaryCurrency} ${form.salary}` : 'Not disclosed'}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500">Deadline</dt>
                <dd>{form.deadline || 'Not set'}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500">Degree &amp; Branches</dt>
                <dd>
                  {[form.degree, form.requiredBranches].filter(Boolean).join(' · ') || 'Open'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500">Graduation Years</dt>
                <dd>{form.graduationYears || 'Not set'}</dd>
              </div>
            </dl>
            <div className="mt-4 space-y-2 text-sm text-slate-700">
              <p className="font-semibold text-slate-900">Description</p>
              <p className="whitespace-pre-wrap">{form.description || 'No description yet.'}</p>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
