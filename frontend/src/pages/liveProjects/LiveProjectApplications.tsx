import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  getLiveProject,
  getProjectWorkspace,
  listProjectApplications,
  selectProjectTeam,
  type LiveProject,
  type ProjectApplication,
  type ProjectTeamMember,
} from '../../services/liveProjectsApi'

export default function LiveProjectApplications() {
  const { projectId } = useParams<{ projectId: string }>()
  const location = useLocation()
  const isTeamView = location.pathname.endsWith('/team')

  const [project, setProject] = useState<LiveProject | null>(null)
  const [applications, setApplications] = useState<ProjectApplication[]>([])
  const [team, setTeam] = useState<ProjectTeamMember[]>([])
  const [selectedRoles, setSelectedRoles] = useState<Record<number, string>>({})
  const [checkedIds, setCheckedIds] = useState<number[]>([])
  const [loading, setLoading] = useState(Boolean(projectId))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const reload = useCallback(async (id: string) => {
    setError('')
    const [projectItem, appItems, workspace] = await Promise.all([
      getLiveProject(id),
      listProjectApplications(id),
      getProjectWorkspace(id),
    ])
    setProject(projectItem)
    setApplications(appItems)
    setTeam(workspace.team)
  }, [])

  useEffect(() => {
    if (!projectId) return
    let active = true
    Promise.all([
      getLiveProject(projectId),
      listProjectApplications(projectId),
      getProjectWorkspace(projectId),
    ])
      .then(([projectItem, appItems, workspace]) => {
        if (!active) return
        setProject(projectItem)
        setApplications(appItems)
        setTeam(workspace.team)
        const defaults: Record<number, string> = {}
        for (const app of appItems) {
          defaults[app.studentId] =
            app.preferredRole || projectItem.requiredRoles[0] || 'Team Member'
        }
        setSelectedRoles(defaults)
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to load applications.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [projectId])

  const toggleStudent = (studentId: number) => {
    setCheckedIds((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId],
    )
  }

  const handleSaveTeam = async () => {
    if (!project || checkedIds.length === 0 || saving) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await selectProjectTeam(
        project.id,
        checkedIds.map((studentId) => ({
          studentId,
          roleTitle: selectedRoles[studentId]?.trim() || 'Team Member',
        })),
      )
      setCheckedIds([])
      await reload(String(project.id))
      setNotice('Selected team members added to the project.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to select team members.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="rounded-xl bg-white p-6 text-sm text-slate-600">Loading applications and team...</p>
  }

  if (!project) {
    return (
      <p role="alert" className="rounded-xl bg-rose-50 p-6 text-sm text-rose-800">
        {error || 'Live project not found.'}
      </p>
    )
  }

  const teamStudentIds = new Set(team.map((member) => member.studentId))

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isTeamView ? 'Team Selection' : 'Project Applications'} · {project.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Team capacity: {team.length} / {project.teamSize} selected
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/live-projects/${project.id}`}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Project Details
          </Link>
          <Link
            to={`/live-projects/${project.id}/workspace`}
            className="rounded-xl bg-blue-950 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Open Workspace
          </Link>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Applicant Pool ({applications.length})
            </h2>
            {checkedIds.length > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveTeam()}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {saving ? 'Adding...' : `Add Selected (${checkedIds.length}) to Team`}
              </button>
            )}
          </div>

          {applications.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No student applications received yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {applications.map((app) => {
                const alreadyInTeam = teamStudentIds.has(app.studentId)
                const isChecked = checkedIds.includes(app.studentId)
                return (
                  <li key={app.id} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <label className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          disabled={alreadyInTeam}
                          checked={alreadyInTeam || isChecked}
                          onChange={() => toggleStudent(app.studentId)}
                          className="mt-1"
                        />
                        <div>
                          <p className="font-semibold text-slate-900">{app.studentName}</p>
                          <p className="text-xs text-slate-500">
                            {app.studentEmail} · {app.department} ({app.graduationYear})
                            {app.cgpa ? ` · CGPA ${app.cgpa}` : ''}
                          </p>
                        </div>
                      </label>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {app.status}
                      </span>
                    </div>

                    {app.skills && (
                      <p className="text-xs text-slate-600">Skills: {app.skills}</p>
                    )}
                    {app.statement && (
                      <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                        {app.statement}
                      </p>
                    )}

                    {!alreadyInTeam && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-600">Assign Role:</span>
                        <input
                          type="text"
                          value={selectedRoles[app.studentId] ?? ''}
                          onChange={(e) =>
                            setSelectedRoles((curr) => ({
                              ...curr,
                              [app.studentId]: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                        />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Selected Project Team ({team.length} / {project.teamSize})
          </h2>

          {team.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Select applicants from the left to build your project team.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {team.map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-slate-900">{member.studentName}</p>
                    <p className="text-xs text-slate-500">
                      {member.studentEmail} · {member.department} ({member.graduationYear})
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                    {member.roleTitle}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  )
}
