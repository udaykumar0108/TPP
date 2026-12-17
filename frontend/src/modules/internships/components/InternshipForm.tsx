import { useState } from 'react'
import type { FormEvent } from 'react'
import type { InternshipFormData } from '../types'

type Props = {
  initialData?: Partial<InternshipFormData>
  submitLabel: string
  onSubmit: (data: InternshipFormData) => Promise<void>
  onCancel: () => void
}

const emptyForm: InternshipFormData = {
  title: '',
  organization: '',
  description: '',
  domain: '',
  required_skills: [],
  duration: '',
  start_date: '',
  end_date: '',
  work_mode: 'ONSITE',
  location: '',
  stipend: null,
  eligibility: '',
  application_deadline: '',
  application_method: 'INTERNAL',
  external_application_url: '',
}

export default function InternshipForm({
  initialData,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState<InternshipFormData>({
    ...emptyForm,
    ...initialData,
    required_skills: initialData?.required_skills ?? [],
  })
  const [skillsText, setSkillsText] = useState(
    (initialData?.required_skills ?? []).join(', ')
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function updateField<K extends keyof InternshipFormData>(
    field: K,
    value: InternshipFormData[K]
  ) {
    setForm((previous) => ({ ...previous, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (new Date(form.end_date) < new Date(form.start_date)) {
      setError('End date must be after the start date.')
      return
    }

    if (new Date(form.application_deadline) < new Date()) {
      setError('Application deadline must be in the future.')
      return
    }

    if (
      form.application_method === 'EXTERNAL' &&
      !form.external_application_url?.trim()
    ) {
      setError('Please enter the external application URL.')
      return
    }

    const payload = {
      ...form,
      required_skills: skillsText
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),
      external_application_url:
        form.application_method === 'EXTERNAL'
          ? form.external_application_url
          : '',
      stipend:
        form.stipend === undefined || form.stipend === null
          ? null
          : Number(form.stipend),
    }

    try {
      setLoading(true)
      await onSubmit(payload)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save internship.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600'
  const labelClass = 'mb-1 block text-sm font-medium text-gray-700'

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>Internship Title *</label>
          <input className={inputClass} required value={form.title}
            onChange={(e) => updateField('title', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Organization *</label>
          <input className={inputClass} required value={form.organization}
            onChange={(e) => updateField('organization', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Domain *</label>
          <input className={inputClass} required value={form.domain}
            onChange={(e) => updateField('domain', e.target.value)}
            placeholder="e.g. Software Development" />
        </div>
        <div>
          <label className={labelClass}>Duration *</label>
          <input className={inputClass} required value={form.duration}
            onChange={(e) => updateField('duration', e.target.value)}
            placeholder="e.g. 3 months" />
        </div>
        <div>
          <label className={labelClass}>Start Date *</label>
          <input type="date" className={inputClass} required value={form.start_date}
            onChange={(e) => updateField('start_date', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>End Date *</label>
          <input type="date" className={inputClass} required value={form.end_date}
            onChange={(e) => updateField('end_date', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Work Mode *</label>
          <select className={inputClass} value={form.work_mode}
            onChange={(e) => updateField('work_mode', e.target.value)}>
            <option value="ONSITE">Onsite</option>
            <option value="REMOTE">Remote</option>
            <option value="HYBRID">Hybrid</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Location *</label>
          <input className={inputClass} required value={form.location}
            onChange={(e) => updateField('location', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Stipend (optional)</label>
          <input type="number" min="0" className={inputClass}
            value={form.stipend ?? ''}
            onChange={(e) => updateField(
              'stipend',
              e.target.value === '' ? null : Number(e.target.value)
            )} />
        </div>
        <div>
          <label className={labelClass}>Application Deadline *</label>
          <input type="date" className={inputClass} required
            value={form.application_deadline}
            onChange={(e) => updateField('application_deadline', e.target.value)} />
        </div>
      </div>

      <div>
        <label className={labelClass}>Description *</label>
        <textarea className={inputClass} rows={4} required
          value={form.description}
          onChange={(e) => updateField('description', e.target.value)} />
      </div>

      <div>
        <label className={labelClass}>Required Skills</label>
        <input className={inputClass} value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
          placeholder="React, Python, SQL (comma separated)" />
      </div>

      <div>
        <label className={labelClass}>Eligibility *</label>
        <textarea className={inputClass} rows={3} required
          value={form.eligibility}
          onChange={(e) => updateField('eligibility', e.target.value)} />
      </div>

      <div>
        <label className={labelClass}>Application Method *</label>
        <select className={inputClass} value={form.application_method}
          onChange={(e) => updateField(
            'application_method',
            e.target.value as InternshipFormData['application_method']
          )}>
          <option value="INTERNAL">Apply Through Platform</option>
          <option value="EXTERNAL">External Application Link</option>
        </select>
      </div>

      {form.application_method === 'EXTERNAL' && (
        <div>
          <label className={labelClass}>External Application URL *</label>
          <input type="url" className={inputClass} required
            value={form.external_application_url ?? ''}
            onChange={(e) => updateField('external_application_url', e.target.value)}
            placeholder="https://example.com/apply" />
        </div>
      )}

      <div className="flex flex-wrap gap-3 border-t pt-5">
        <button type="submit" disabled={loading}
          className="rounded-lg bg-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50">
          {loading ? 'Saving...' : submitLabel}
        </button>
        <button type="button" onClick={onCancel}
          className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          Cancel
        </button>
      </div>
    </form>
  )
}
