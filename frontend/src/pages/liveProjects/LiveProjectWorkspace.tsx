import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  createProjectProgress,
  createProjectTask,
  getProjectWorkspace,
  projectStatusBadgeClass,
  reviewProjectDeliverable,
  submitProjectDeliverable,
  updateProjectTask,
  type ProjectDeliverable,
  type ProjectTask,
  type ProjectTaskPriority,
  type ProjectTaskStatus,
  type ProjectWorkspace,
} from '../../services/liveProjectsApi'

type WorkspaceTab = 'tasks' | 'progress' | 'deliverables' | 'review'

const TASK_STATUSES: ProjectTaskStatus[] = ['To Do', 'In Progress', 'In Review', 'Done']

function initialTabFromPath(pathname: string): WorkspaceTab {
  if (pathname.endsWith('/progress')) return 'progress'
  if (pathname.endsWith('/deliverables')) return 'deliverables'
  if (pathname.endsWith('/review')) return 'review'
  return 'tasks'
}

export default function LiveProjectWorkspace() {
  const { projectId } = useParams<{ projectId: string }>()
  const location = useLocation()
  const [tab, setTab] = useState<WorkspaceTab>(() => initialTabFromPath(location.pathname))
  const [workspace, setWorkspace] = useState<ProjectWorkspace | null>(null)
  const [loading, setLoading] = useState(Boolean(projectId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Task creation state
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDesc, setTaskDesc] = useState('')
  const [taskAssignee, setTaskAssignee] = useState('')
  const [taskPriority, setTaskPriority] = useState<ProjectTaskPriority>('Medium')
  const [taskDueDate, setTaskDueDate] = useState('')

  // Progress update state
  const [progressSummary, setProgressSummary] = useState('')
  const [progressPct, setProgressPct] = useState('0')
  const [progressBlockers, setProgressBlockers] = useState('')

  // Deliverable submission state
  const [delivTitle, setDelivTitle] = useState('')
  const [delivUrl, setDelivUrl] = useState('')
  const [delivDesc, setDelivDesc] = useState('')

  // Review feedback state
  const [reviewFeedback, setReviewFeedback] = useState<Record<number, string>>({})

  const loadWorkspace = useCallback(async (id: string) => {
    const data = await getProjectWorkspace(id)
    setWorkspace(data)
    setProgressPct(String(data.project.completionPercentage))
  }, [])

  useEffect(() => {
    if (!projectId) return
    let active = true
    getProjectWorkspace(projectId)
      .then((data) => {
        if (!active) return
        setWorkspace(data)
        setProgressPct(String(data.project.completionPercentage))
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to load workspace.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [projectId])

  if (loading) {
    return <p className="rounded-xl bg-white p-6 text-sm text-slate-600">Loading project workspace...</p>
  }

  if (!workspace) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-rose-700">{error || 'Workspace unavailable.'}</p>
        <Link
          to="/live-projects"
          className="mt-4 inline-block rounded-xl bg-blue-950 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Live Projects
        </Link>
      </div>
    )
  }

  const { project, team, tasks, progressUpdates, deliverables } = workspace

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await createProjectTask({
        projectId: project.id,
        title: taskTitle.trim(),
        description: taskDesc,
        assignedToStudentId: taskAssignee ? Number(taskAssignee) : null,
        priority: taskPriority,
        dueDate: taskDueDate || null,
      })
      setTaskTitle('')
      setTaskDesc('')
      setTaskAssignee('')
      setTaskDueDate('')
      await loadWorkspace(String(project.id))
      setNotice('Task created and assigned.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to create task.')
    } finally {
      setBusy(false)
    }
  }

  const handleTaskStatus = async (task: ProjectTask, status: ProjectTaskStatus) => {
    setBusy(true)
    setError('')
    try {
      await updateProjectTask(task.id, { status })
      await loadWorkspace(String(project.id))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update task status.')
    } finally {
      setBusy(false)
    }
  }

  const handleProgressSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await createProjectProgress({
        projectId: project.id,
        summary: progressSummary.trim(),
        completionPercentage: Number(progressPct),
        blockers: progressBlockers,
      })
      setProgressSummary('')
      setProgressBlockers('')
      await loadWorkspace(String(project.id))
      setNotice('Progress update recorded.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save progress update.')
    } finally {
      setBusy(false)
    }
  }

  const handleDeliverableSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await submitProjectDeliverable({
        projectId: project.id,
        title: delivTitle.trim(),
        submissionUrl: delivUrl.trim(),
        description: delivDesc,
      })
      setDelivTitle('')
      setDelivUrl('')
      setDelivDesc('')
      await loadWorkspace(String(project.id))
      setNotice('Deliverable submitted for review.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to submit deliverable.')
    } finally {
      setBusy(false)
    }
  }

  const handleReview = async (
    deliverable: ProjectDeliverable,
    status: 'Approved' | 'Changes Requested' | 'Rejected',
  ) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await reviewProjectDeliverable(deliverable.id, {
        status,
        feedback: reviewFeedback[deliverable.id],
      })
      await loadWorkspace(String(project.id))
      setNotice(`Deliverable "${deliverable.title}" marked ${status}.`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to submit review.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{project.title} · Workspace</h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${projectStatusBadgeClass(project.status)}`}
            >
              {project.status}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            Client: <strong>{project.clientName}</strong> · Team: {team.length} /{' '}
            {project.teamSize} · Completion: <strong>{project.completionPercentage}%</strong>
          </p>
          <div className="h-2 w-72 max-w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${project.completionPercentage}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/live-projects/${project.id}`}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Project Details
          </Link>
          {project.canManage && (
            <Link
              to={`/live-projects/${project.id}/team`}
              className="rounded-xl border border-blue-300 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
            >
              Manage Team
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

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['tasks', `Task List (${tasks.length})`],
            ['progress', `Progress Updates (${progressUpdates.length})`],
            ['deliverables', `Deliverables (${deliverables.length})`],
            ['review', 'Feedback / Review'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === key
                ? 'bg-blue-950 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'tasks' && (
        <div className="space-y-6">
          {project.canManage && (
            <form
              onSubmit={handleCreateTask}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
            >
              <h2 className="text-base font-bold text-slate-900">Assign New Task</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Task title *"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {team.map((member) => (
                    <option key={member.studentId} value={member.studentId}>
                      {member.studentName} ({member.roleTitle})
                    </option>
                  ))}
                </select>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as ProjectTaskPriority)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                </select>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <input
                  type="text"
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Task instructions (optional)"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-blue-950 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  Assign Task
                </button>
              </div>
            </form>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Project Tasks</h2>
            {tasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No tasks assigned yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-200">
                {tasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500">
                        Assignee: {task.assigneeName || 'Unassigned'} · Priority: {task.priority}
                        {task.dueDate ? ` · Due ${task.dueDate}` : ''}
                      </p>
                      {task.description && (
                        <p className="mt-1 text-xs text-slate-600">{task.description}</p>
                      )}
                    </div>
                    <select
                      value={task.status}
                      disabled={busy}
                      onChange={(e) =>
                        void handleTaskStatus(task, e.target.value as ProjectTaskStatus)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                    >
                      {TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'progress' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleProgressSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Post Progress Update</h2>
            <label className="block text-sm font-semibold text-slate-700">
              Completion Percentage (0–100)
              <input
                type="number"
                min={0}
                max={100}
                required
                value={progressPct}
                onChange={(e) => setProgressPct(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Progress Summary *
              <textarea
                rows={3}
                required
                value={progressSummary}
                onChange={(e) => setProgressSummary(e.target.value)}
                placeholder="What milestones were completed?"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Blockers (optional)
              <textarea
                rows={2}
                value={progressBlockers}
                onChange={(e) => setProgressBlockers(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              Submit Update
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-slate-900">Progress History</h2>
            {progressUpdates.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No updates yet.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {progressUpdates.map((item) => (
                  <li key={item.id} className="py-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{item.authorName}</span>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                        {item.completionPercentage}%
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">{item.summary}</p>
                    {item.blockers && (
                      <p className="mt-1 text-xs text-rose-700">Blockers: {item.blockers}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'deliverables' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleDeliverableSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Submit Deliverable</h2>
            <label className="block text-sm font-semibold text-slate-700">
              Deliverable Title *
              <input
                type="text"
                required
                value={delivTitle}
                onChange={(e) => setDelivTitle(e.target.value)}
                placeholder="e.g., Milestone 1 API & Demo"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Submission URL (GitHub / Drive / Demo) *
              <input
                type="url"
                required
                value={delivUrl}
                onChange={(e) => setDelivUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Notes (optional)
              <textarea
                rows={3}
                value={delivDesc}
                onChange={(e) => setDelivDesc(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              Submit Work
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-slate-900">Submitted Deliverables</h2>
            {deliverables.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No deliverables submitted yet.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {deliverables.map((item) => (
                  <li key={item.id} className="py-3 text-sm space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{item.title}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">By {item.submittedByName}</p>
                    <a
                      href={item.submissionUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs font-semibold text-blue-700 underline"
                    >
                      Open Submission Link
                    </a>
                    {item.feedback && (
                      <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
                        Feedback: {item.feedback}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'review' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">Deliverable Feedback &amp; Review</h2>
          {deliverables.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No deliverables are awaiting review.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {deliverables.map((item) => (
                <li key={item.id} className="py-4 space-y-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">
                        Submitted by {item.submittedByName} ·{' '}
                        <a
                          href={item.submissionUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-700 underline"
                        >
                          {item.submissionUrl}
                        </a>
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {item.status}
                    </span>
                  </div>

                  {item.description && <p className="text-slate-700">{item.description}</p>}
                  {item.feedback && (
                    <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                      Reviewed by {item.reviewedByName || 'Partner'}: {item.feedback}
                    </p>
                  )}

                  {project.canManage && (
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <input
                        type="text"
                        value={reviewFeedback[item.id] ?? ''}
                        onChange={(e) =>
                          setReviewFeedback((curr) => ({ ...curr, [item.id]: e.target.value }))
                        }
                        placeholder="Enter review feedback..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleReview(item, 'Approved')}
                          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleReview(item, 'Changes Requested')}
                          className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          Request Changes
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleReview(item, 'Rejected')}
                          className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </section>
  )
}
