import { apiFetch } from './api'

export type LiveProjectStatus =
  | 'Draft'
  | 'Published'
  | 'In Progress'
  | 'Completed'
  | 'Archived'

export type ProjectApplicationStatus =
  | 'Pending'
  | 'Selected'
  | 'Rejected'
  | 'Withdrawn'

export type ProjectTaskStatus = 'To Do' | 'In Progress' | 'In Review' | 'Done'
export type ProjectTaskPriority = 'Low' | 'Medium' | 'High'
export type ProjectDeliverableStatus =
  | 'Submitted'
  | 'Approved'
  | 'Changes Requested'
  | 'Rejected'

export type LiveProject = {
  id: number
  title: string
  clientName: string
  domain: string
  businessDescription: string
  scope: string
  deliverablesSummary: string
  technologies: string[]
  duration: string
  teamSize: number
  requiredRoles: string[]
  mentorName: string | null
  mentorEmail: string | null
  companyId: number | null
  collegeId: number | null
  ownerUserId: number
  ownerName: string | null
  status: LiveProjectStatus
  completionPercentage: number
  deadline: string | null
  createdAt: string
  updatedAt: string
  applicationCount: number
  teamCount: number
  myApplicationStatus: ProjectApplicationStatus | null
  isTeamMember: boolean
  canManage: boolean
}

export type LiveProjectWritePayload = {
  title: string
  clientName: string
  domain: string
  businessDescription: string
  scope: string
  deliverablesSummary: string
  technologies: string[]
  duration: string
  teamSize: number
  requiredRoles: string[]
  mentorName: string | null
  mentorEmail: string | null
  deadline: string | null
  status: LiveProjectStatus
}

export type ProjectApplication = {
  id: number
  projectId: number
  studentId: number
  studentUserId: number
  studentName: string
  studentEmail: string
  department: string
  graduationYear: string
  cgpa: string | null
  skills: string | null
  preferredRole: string | null
  statement: string | null
  status: ProjectApplicationStatus
  appliedAt: string
  reviewedAt: string | null
}

export type ProjectTeamMember = {
  id: number
  projectId: number
  studentId: number
  studentUserId: number
  studentName: string
  studentEmail: string
  department: string
  graduationYear: string
  roleTitle: string
  joinedAt: string
}

export type ProjectTask = {
  id: number
  projectId: number
  title: string
  description: string | null
  assignedToStudentId: number | null
  assigneeName: string | null
  status: ProjectTaskStatus
  priority: ProjectTaskPriority
  dueDate: string | null
  createdByUserId: number
  createdAt: string
  updatedAt: string
}

export type ProjectProgressUpdate = {
  id: number
  projectId: number
  authorUserId: number
  authorName: string
  summary: string
  completionPercentage: number
  blockers: string | null
  createdAt: string
}

export type ProjectDeliverable = {
  id: number
  projectId: number
  submittedByUserId: number
  submittedByName: string
  title: string
  description: string | null
  submissionUrl: string
  status: ProjectDeliverableStatus
  feedback: string | null
  reviewedByUserId: number | null
  reviewedByName: string | null
  submittedAt: string
  reviewedAt: string | null
}

export type ProjectWorkspace = {
  project: LiveProject
  team: ProjectTeamMember[]
  tasks: ProjectTask[]
  progressUpdates: ProjectProgressUpdate[]
  deliverables: ProjectDeliverable[]
}

export function listLiveProjects(params: {
  search?: string
  domain?: string
  status?: LiveProjectStatus | ''
} = {}): Promise<LiveProject[]> {
  const query = new URLSearchParams()
  if (params.search?.trim()) query.set('search', params.search.trim())
  if (params.domain?.trim()) query.set('domain', params.domain.trim())
  if (params.status) query.set('status', params.status)
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return apiFetch<LiveProject[]>(`/api/live-projects${suffix}`)
}

export function getLiveProject(projectId: number | string): Promise<LiveProject> {
  return apiFetch<LiveProject>(`/api/live-projects/${projectId}`)
}

export function createLiveProject(
  payload: LiveProjectWritePayload,
): Promise<LiveProject> {
  return apiFetch<LiveProject>('/api/live-projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateLiveProject(
  projectId: number | string,
  payload: Partial<LiveProjectWritePayload> & { completionPercentage?: number },
): Promise<LiveProject> {
  return apiFetch<LiveProject>(`/api/live-projects/${projectId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function publishLiveProject(projectId: number | string): Promise<LiveProject> {
  return apiFetch<LiveProject>(`/api/live-projects/${projectId}/publish`, {
    method: 'POST',
  })
}

export function applyToLiveProject(
  projectId: number | string,
  payload: { preferredRole?: string; statement?: string },
): Promise<ProjectApplication> {
  return apiFetch<ProjectApplication>(`/api/live-projects/${projectId}/applications`, {
    method: 'POST',
    body: JSON.stringify({
      preferredRole: payload.preferredRole?.trim() || null,
      statement: payload.statement?.trim() || null,
    }),
  })
}

export function listProjectApplications(
  projectId: number | string,
): Promise<ProjectApplication[]> {
  return apiFetch<ProjectApplication[]>(`/api/live-projects/${projectId}/applications`)
}

export function selectProjectTeam(
  projectId: number | string,
  members: Array<{ studentId: number; roleTitle: string }>,
): Promise<ProjectTeamMember[]> {
  return apiFetch<ProjectTeamMember[]>(`/api/live-projects/${projectId}/teams`, {
    method: 'POST',
    body: JSON.stringify({ members }),
  })
}

export function getProjectWorkspace(
  projectId: number | string,
): Promise<ProjectWorkspace> {
  return apiFetch<ProjectWorkspace>(`/api/live-projects/${projectId}/workspace`)
}

export function createProjectTask(payload: {
  projectId: number
  title: string
  description?: string
  assignedToStudentId?: number | null
  priority: ProjectTaskPriority
  dueDate?: string | null
}): Promise<ProjectTask> {
  return apiFetch<ProjectTask>('/api/project-tasks', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      description: payload.description?.trim() || null,
      assignedToStudentId: payload.assignedToStudentId ?? null,
      dueDate: payload.dueDate || null,
    }),
  })
}

export function updateProjectTask(
  taskId: number,
  payload: {
    status?: ProjectTaskStatus
    assignedToStudentId?: number | null
    priority?: ProjectTaskPriority
    title?: string
    description?: string | null
    dueDate?: string | null
  },
): Promise<ProjectTask> {
  return apiFetch<ProjectTask>(`/api/project-tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function createProjectProgress(payload: {
  projectId: number
  summary: string
  completionPercentage: number
  blockers?: string
}): Promise<ProjectProgressUpdate> {
  return apiFetch<ProjectProgressUpdate>('/api/project-progress', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      blockers: payload.blockers?.trim() || null,
    }),
  })
}

export function submitProjectDeliverable(payload: {
  projectId: number
  title: string
  description?: string
  submissionUrl: string
}): Promise<ProjectDeliverable> {
  return apiFetch<ProjectDeliverable>('/api/project-deliverables', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      description: payload.description?.trim() || null,
    }),
  })
}

export function reviewProjectDeliverable(
  deliverableId: number,
  payload: {
    status: 'Approved' | 'Changes Requested' | 'Rejected'
    feedback?: string
  },
): Promise<ProjectDeliverable> {
  return apiFetch<ProjectDeliverable>(`/api/project-deliverables/${deliverableId}/review`, {
    method: 'POST',
    body: JSON.stringify({
      status: payload.status,
      feedback: payload.feedback?.trim() || null,
    }),
  })
}

export function projectStatusBadgeClass(status: LiveProjectStatus): string {
  switch (status) {
    case 'Draft':
      return 'bg-amber-50 text-amber-800 border border-amber-200'
    case 'Published':
      return 'bg-blue-50 text-blue-800 border border-blue-200'
    case 'In Progress':
      return 'bg-indigo-50 text-indigo-800 border border-indigo-200'
    case 'Completed':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200'
    case 'Archived':
      return 'bg-slate-100 text-slate-700 border border-slate-300'
  }
}
