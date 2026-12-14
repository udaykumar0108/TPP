import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import {
  applyToLiveProject,
  getLiveProject,
  projectStatusBadgeClass,
  publishLiveProject,
  updateLiveProject,
  type LiveProject,
} from '../../services/liveProjectsApi'

export default function LiveProjectDetails() {
  const { user } = useAuth()
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()

  const [project, setProject] = useState<LiveProject | null>(null)
  const [preferredRole, setPreferredRole] = useState('')
  const [statement, setStatement] = useState('')
  const [loading, setLoading] = useState(Boolean(projectId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!projectId) return
    let active = true
    getLiveProject(projectId)
      .then((item) => {
        if (active) setProject(item)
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
    return <p className="rounded-xl bg-white p-6 text-sm text-slate-600">Loading project details...</p>
  }

  if (!project) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-rose-700">{error || 'Live project not found.'}</p>
        <Link
          to="/live-projects"
          className="mt-4 inline-block rounded-xl bg-blue-950 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Live Projects
        </Link>
      </div>
    )
  }

  const canApply =
    user?.role === 'Student' &&
    (project.status === 'Published' || project.status === 'In Progress') &&
    !project.myApplicationStatus &&
    !project.isTeamMember

  const handleApply = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await applyToLiveProject(project.id, { preferredRole, statement })
      setProject(await getLiveProject(project.id))
      setNotice('Your application was submitted successfully.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to apply to project.')
    } finally {
      setBusy(false)
    }
  }

  const handlePublish = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      setProject(await publishLiveProject(project.id))
      setNotice('Live project published.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to publish project.')
    } finally {
      setBusy(false)
    }
  }

  const handleMarkComplete = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      setProject(
        await updateLiveProject(project.id, {
          status: 'Completed',
          completionPercentage: 100,
        }),
      )
      setNotice('Project marked as Completed.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to complete project.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{project.title}</h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${projectStatusBadgeClass(project.status)}`}
            >
              {project.status}
            </span>
          </div>
          <p className="mt-1 text-sm font-semibold text-blue-700">
            {project.clientName} · {project.domain}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/live-projects"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            All Projects
          </Link>
          {(project.canManage || project.isTeamMember) && (
            <Link
              to={`/live-projects/${project.id}/workspace`}
              className="rounded-xl bg-blue-950 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Project Workspace
            </Link>
          )}
        </div>
      </header>

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        <div>
          <div className="flex items-center justify-between text-sm font-semibold text-slate-700">
            <span>Project Completion</span>
            <span>{project.completionPercentage}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${project.completionPercentage}%` }}
            />
          </div>
        </div>

        <dl className="grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2 md:grid-cols-3">
          <div>
            <dt className="font-semibold text-slate-500">Client</dt>
            <dd className="mt-1 text-slate-900">{project.clientName}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Domain</dt>
            <dd className="mt-1 text-slate-900">{project.domain}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Duration</dt>
            <dd className="mt-1 text-slate-900">{project.duration}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Team Size</dt>
            <dd className="mt-1 text-slate-900">
              {project.teamCount} / {project.teamSize} selected
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Mentor</dt>
            <dd className="mt-1 text-slate-900">
              {project.mentorName || '—'}
              {project.mentorEmail ? ` (${project.mentorEmail})` : ''}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Application Deadline</dt>
            <dd className="mt-1 text-slate-900">{project.deadline || 'Open'}</dd>
          </div>
          <div className="sm:col-span-2 md:col-span-3">
            <dt className="font-semibold text-slate-500">Technologies</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {project.technologies.length > 0 ? (
                project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800"
                  >
                    {tech}
                  </span>
                ))
              ) : (
                <span className="text-slate-600">Not specified</span>
              )}
            </dd>
          </div>
          <div className="sm:col-span-2 md:col-span-3">
            <dt className="font-semibold text-slate-500">Required Team Roles</dt>
            <dd className="mt-1 text-slate-900">
              {project.requiredRoles.length > 0 ? project.requiredRoles.join(', ') : 'Flexible'}
            </dd>
          </div>
        </dl>

        <div className="space-y-4 text-sm text-slate-700">
          <div>
            <h2 className="font-bold text-slate-900">Business Description</h2>
            <p className="mt-1 whitespace-pre-wrap">{project.businessDescription}</p>
          </div>
          <div>
            <h2 className="font-bold text-slate-900">Project Scope</h2>
            <p className="mt-1 whitespace-pre-wrap">{project.scope}</p>
          </div>
          <div>
            <h2 className="font-bold text-slate-900">Expected Deliverables</h2>
            <p className="mt-1 whitespace-pre-wrap">{project.deliverablesSummary}</p>
          </div>
        </div>

        {project.canManage && (
          <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => navigate(`/live-projects/${project.id}/edit`)}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
            >
              Edit Project
            </button>
            {(project.status === 'Draft' || project.status === 'Archived') && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePublish()}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                Publish Project
              </button>
            )}
            {project.status === 'In Progress' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleMarkComplete()}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                Mark Completed
              </button>
            )}
            <Link
              to={`/live-projects/${project.id}/applications`}
              className="rounded-xl border border-blue-300 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
            >
              Applications ({project.applicationCount})
            </Link>
            <Link
              to={`/live-projects/${project.id}/team`}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Team Selection
            </Link>
          </div>
        )}
      </div>

      {user?.role === 'Student' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Project Participation</h2>
          {project.isTeamMember ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
              <span>You are a selected member of this project team.</span>
              <Link
                to={`/live-projects/${project.id}/workspace`}
                className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
              >
                Go to Project Workspace
              </Link>
            </div>
          ) : project.myApplicationStatus ? (
            <p className="mt-3 rounded-xl bg-blue-50 p-4 text-sm font-medium text-blue-900">
              Application status: <strong>{project.myApplicationStatus}</strong>
            </p>
          ) : canApply ? (
            <form onSubmit={handleApply} className="mt-4 space-y-4">
              <label className="block text-sm font-semibold text-slate-700">
                Preferred Role
                <input
                  type="text"
                  maxLength={100}
                  value={preferredRole}
                  onChange={(e) => setPreferredRole(e.target.value)}
                  placeholder={
                    project.requiredRoles.length > 0
                      ? `e.g., ${project.requiredRoles[0]}`
                      : 'e.g., Full Stack Developer'
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Why do you want to join this project?
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  placeholder="Share relevant skills, coursework, or prior projects..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {busy ? 'Submitting...' : 'Apply for Project'}
              </button>
            </form>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              Applications are currently closed for this project.
            </p>
          )}
        </section>
      )}
    </section>
  )
}
