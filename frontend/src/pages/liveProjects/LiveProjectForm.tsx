import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  createLiveProject,
  getLiveProject,
  updateLiveProject,
  type LiveProject,
  type LiveProjectStatus,
} from '../../services/liveProjectsApi'

type FormValues = {
  title: string
  clientName: string
  domain: string
  technologies: string
  businessDescription: string
  scope: string
  deliverablesSummary: string
  duration: string
  teamSize: string
  requiredRoles: string
  mentorName: string
  mentorEmail: string
  deadline: string
  status: LiveProjectStatus
}

const EMPTY_VALUES: FormValues = {
  title: '',
  clientName: '',
  domain: '',
  technologies: '',
  businessDescription: '',
  scope: '',
  deliverablesSummary: '',
  duration: '8 weeks',
  teamSize: '4',
  requiredRoles: '',
  mentorName: '',
  mentorEmail: '',
  deadline: '',
  status: 'Draft',
}

function toFormValues(project: LiveProject): FormValues {
  return {
    title: project.title,
    clientName: project.clientName,
    domain: project.domain,
    technologies: project.technologies.join(', '),
    businessDescription: project.businessDescription,
    scope: project.scope,
    deliverablesSummary: project.deliverablesSummary,
    duration: project.duration,
    teamSize: String(project.teamSize),
    requiredRoles: project.requiredRoles.join(', '),
    mentorName: project.mentorName ?? '',
    mentorEmail: project.mentorEmail ?? '',
    deadline: project.deadline ?? '',
    status: project.status,
  }
}

const inputClass =
  'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20'

function splitCsv(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function LiveProjectFormBody({
  projectId,
  initialValues,
}: {
  projectId?: string
  initialValues: FormValues
}) {
  const navigate = useNavigate()
  const [form, setForm] = useState<FormValues>(initialValues)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const update = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const handleSubmit = (targetStatus?: LiveProjectStatus) => async (event?: FormEvent) => {
    event?.preventDefault()
    setSubmitting(true)
    setError('')
    const status = targetStatus ?? form.status
    const payload = {
      title: form.title.trim(),
      clientName: form.clientName.trim(),
      domain: form.domain.trim(),
      businessDescription: form.businessDescription.trim(),
      scope: form.scope.trim(),
      deliverablesSummary: form.deliverablesSummary.trim(),
      technologies: splitCsv(form.technologies),
      duration: form.duration.trim(),
      teamSize: Number(form.teamSize) || 4,
      requiredRoles: splitCsv(form.requiredRoles),
      mentorName: form.mentorName.trim() || null,
      mentorEmail: form.mentorEmail.trim() || null,
      deadline: form.deadline || null,
      status,
    }
    try {
      const saved = projectId
        ? await updateLiveProject(projectId, payload)
        : await createLiveProject(payload)
      navigate(`/live-projects/${saved.id}`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save live project.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {projectId ? 'Edit Live Project' : 'Create Live Industry Project'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Define client context, technologies, scope, deliverables, team size, and mentor details.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(projectId ? `/live-projects/${projectId}` : '/live-projects')}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      <form
        onSubmit={handleSubmit()}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-700">
            Project Title *
            <input
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="e.g., AI Campus Placement Analytics"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Client Name *
            <input
              type="text"
              required
              minLength={2}
              maxLength={150}
              value={form.clientName}
              onChange={(e) => update('clientName', e.target.value)}
              placeholder="e.g., Acme FinTech"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Industry Domain *
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={form.domain}
              onChange={(e) => update('domain', e.target.value)}
              placeholder="e.g., FinTech, Healthcare, EdTech"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Technologies (comma separated)
            <input
              type="text"
              value={form.technologies}
              onChange={(e) => update('technologies', e.target.value)}
              placeholder="e.g., React, FastAPI, PostgreSQL"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Duration *
            <input
              type="text"
              required
              maxLength={80}
              value={form.duration}
              onChange={(e) => update('duration', e.target.value)}
              placeholder="e.g., 8 weeks"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Team Size *
            <input
              type="number"
              min={1}
              max={50}
              required
              value={form.teamSize}
              onChange={(e) => update('teamSize', e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Required Roles (comma separated)
            <input
              type="text"
              value={form.requiredRoles}
              onChange={(e) => update('requiredRoles', e.target.value)}
              placeholder="e.g., Frontend Lead, Backend Engineer, QA"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Application Deadline
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => update('deadline', e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Mentor Name
            <input
              type="text"
              maxLength={150}
              value={form.mentorName}
              onChange={(e) => update('mentorName', e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Mentor Email
            <input
              type="email"
              maxLength={255}
              value={form.mentorEmail}
              onChange={(e) => update('mentorEmail', e.target.value)}
              className={inputClass}
            />
          </label>
          {projectId && (
            <label className="block text-sm font-semibold text-slate-700">
              Project Status
              <select
                value={form.status}
                onChange={(e) => update('status', e.target.value as LiveProjectStatus)}
                className={inputClass}
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Archived">Archived</option>
              </select>
            </label>
          )}
        </div>

        <label className="block text-sm font-semibold text-slate-700">
          Business Description *
          <textarea
            rows={3}
            required
            value={form.businessDescription}
            onChange={(e) => update('businessDescription', e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Project Scope *
          <textarea
            rows={3}
            required
            value={form.scope}
            onChange={(e) => update('scope', e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Expected Deliverables *
          <textarea
            rows={3}
            required
            value={form.deliverablesSummary}
            onChange={(e) => update('deliverablesSummary', e.target.value)}
            className={inputClass}
          />
        </label>

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
          {!projectId && (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit('Draft')()}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save Draft'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit('Published')()}
                className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {submitting ? 'Publishing...' : 'Publish Live Project'}
              </button>
            </>
          )}
          {projectId && (
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          )}
        </div>
      </form>
    </section>
  )
}

export default function LiveProjectForm() {
  const { projectId } = useParams<{ projectId: string }>()
  const [loadedProject, setLoadedProject] = useState<LiveProject | null>(null)
  const [loading, setLoading] = useState(Boolean(projectId))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!projectId) return
    let active = true
    getLiveProject(projectId)
      .then((item) => {
        if (active) setLoadedProject(item)
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load project.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [projectId])

  if (loading) {
    return <p className="rounded-xl bg-white p-6 text-sm text-slate-600">Loading project...</p>
  }
  if (projectId && !loadedProject) {
    return (
      <p role="alert" className="rounded-xl bg-rose-50 p-6 text-sm text-rose-800">
        {error || 'Live project not found.'}
      </p>
    )
  }

  return (
    <LiveProjectFormBody
      key={loadedProject ? String(loadedProject.id) : 'new'}
      projectId={projectId}
      initialValues={loadedProject ? toFormValues(loadedProject) : EMPTY_VALUES}
    />
  )
}
