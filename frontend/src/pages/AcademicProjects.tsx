

import { useCallback, useEffect, useState } from 'react'
import { API_BASE_URL } from '../config/apiBase'

const API_URL = `${API_BASE_URL}/api/academic-projects`
const STUDENT_ID = 102
const STUDENT_EMAIL = 'test.student@example.com'
const OWNER_ID = 1

type Project = {
  id: number
  title: string
  description: string
  domain: string
  technologies: string
  skills: string
  teamSize: number
  duration: string
  eligibility: string
  mentor: string
  deliverables: string
  deadline: string
  status: string
  isPublished: boolean
  participants: string[]
  participantIds: number[]
  progress: number
}

type Application = {
  id: number
  projectId: number
  studentId: number
  studentName: string
  status: string
}

type Submission = {
  id: number
  projectId: number
  studentId: number
  studentName: string
  description: string
  link: string
  feedback: string
  status: string
}

type ApiProject = {
  id: number
  title: string
  description: string
  domain: string
  technologies?: string
  required_skills?: string
  team_size: number
  duration: string
  eligibility?: string
  mentor?: string
  deliverables?: string
  owner_id: number
  is_published: boolean
  progress: number
  status: string
}

type ProjectForm = {
  title: string
  description: string
  domain: string
  technologies: string
  required_skills: string
  team_size: number
  duration: string
  eligibility: string
  mentor: string
  deliverables: string
  is_published: boolean
}

const emptyProjectForm: ProjectForm = {
  title: '',
  description: '',
  domain: '',
  technologies: '',
  required_skills: '',
  team_size: 4,
  duration: '',
  eligibility: '',
  mentor: '',
  deliverables: '',
  is_published: true,
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(data?.detail || `Request failed (${response.status})`)
  }

  return data as T
}

function AcademicProjects() {
  const [activeTab, setActiveTab] = useState('Student')
  const [projects, setProjects] = useState<Project[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [search, setSearch] = useState('')
  const [studentName, setStudentName] = useState('Test Student')
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [submissionProject, setSubmissionProject] = useState('')
  const [submissionDescription, setSubmissionDescription] = useState('')
  const [submissionLink, setSubmissionLink] = useState('')
  const [feedbackText, setFeedbackText] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // New project creation state
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [projectForm, setProjectForm] = useState<ProjectForm>(emptyProjectForm)
  const [creatingProject, setCreatingProject] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const apiProjects = await apiRequest<ApiProject[]>(
        `/?include_unpublished=true&owner_id=${OWNER_ID}`
      )

      const participantResults = await Promise.all(
        apiProjects.map(async (project): Promise<[number, any[]]> => {
          try {
            const result = await apiRequest<any[]>(
              `/${project.id}/participants?owner_id=${OWNER_ID}`
            )
            return [project.id, result]
          } catch {
            return [project.id, [] as any[]]
          }
        })
      )

      const participantMap = new Map<number, any[]>(participantResults)

      const mappedProjects: Project[] = apiProjects.map((project) => {
        const participants = participantMap.get(project.id) || []
        const selected = participants.filter((item) => item.status === 'Selected')

        return {
          id: project.id,
          title: project.title,
          description: project.description,
          domain: project.domain,
          technologies: project.technologies || '',
          skills: project.required_skills || '',
          teamSize: project.team_size,
          duration: project.duration,
          eligibility: project.eligibility || '',
          mentor: project.mentor || '',
          deliverables: project.deliverables || '',
          deadline: 'Not specified',
          status: project.status,
          isPublished: project.is_published,
          participants: selected.map((item) => item.student_name),
          participantIds: selected.map((item) => item.student_id),
          progress: project.progress,
        }
      })

      const mappedApplications: Application[] = []
      participantResults.forEach(([projectId, participants]) => {
        participants.forEach((item) => {
          mappedApplications.push({
            id: item.id,
            projectId,
            studentId: item.student_id,
            studentName: item.student_name,
            status: item.status,
          })
        })
      })

      const submissionResults = await Promise.all(
        apiProjects.map(async (project) => {
          try {
            return await apiRequest<any[]>(
              `/${project.id}/submissions?owner_id=${OWNER_ID}`
            )
          } catch {
            return []
          }
        })
      )

      const mappedSubmissions: Submission[] = submissionResults
        .flat()
        .map((item) => ({
          id: item.id,
          projectId: item.project_id,
          studentId: item.student_id,
          studentName:
            mappedApplications.find((app) => app.studentId === item.student_id)
              ?.studentName || `Student ${item.student_id}`,
          description: item.description || item.deliverable_title,
          link: item.submission_url || '',
          feedback: item.feedback || '',
          status: item.status,
        }))

      setProjects(mappedProjects)
      setApplications(mappedApplications)
      setSubmissions(mappedSubmissions)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData, refreshKey])

  // Create a new academic project through the backend
  async function createProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (
      !projectForm.title.trim() ||
      !projectForm.description.trim() ||
      !projectForm.domain.trim() ||
      !projectForm.technologies.trim() ||
      !projectForm.required_skills.trim() ||
      !projectForm.duration.trim() ||
      !projectForm.eligibility.trim() ||
      !projectForm.mentor.trim() ||
      !projectForm.deliverables.trim()
    ) {
      alert('Please complete all project details.')
      return
    }

    if (projectForm.team_size < 1 || projectForm.team_size > 100) {
      alert('Team size must be between 1 and 100.')
      return
    }

    setCreatingProject(true)

    try {
      const created = await apiRequest<ApiProject>('/', {
        method: 'POST',
        body: JSON.stringify({
          ...projectForm,
          title: projectForm.title.trim(),
          description: projectForm.description.trim(),
          domain: projectForm.domain.trim(),
          technologies: projectForm.technologies.trim(),
          required_skills: projectForm.required_skills.trim(),
          duration: projectForm.duration.trim(),
          eligibility: projectForm.eligibility.trim(),
          mentor: projectForm.mentor.trim(),
          deliverables: projectForm.deliverables.trim(),
          owner_id: OWNER_ID,
        }),
      })

      alert(
        `Project "${created.title}" created successfully! Project ID: ${created.id}`
      )

      setProjectForm(emptyProjectForm)
      setShowProjectForm(false)
      setRefreshKey((value) => value + 1)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Unable to create project.')
    } finally {
      setCreatingProject(false)
    }
  }

  const filteredProjects = projects.filter((project) =>
    `${project.title} ${project.domain} ${project.technologies}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const publishedProjects = filteredProjects.filter(
    (project) =>
      project.isPublished &&
      !['Completed', 'Cancelled'].includes(project.status)
  )

  const myApplications = applications.filter(
    (application) => application.studentId === STUDENT_ID
  )

  const myProjects = projects.filter((project) =>
    project.participantIds.includes(STUDENT_ID)
  )

  const mySubmissions = submissions.filter(
    (submission) => submission.studentId === STUDENT_ID
  )

  async function applyProject(projectId: number) {
    if (!studentName.trim()) {
      alert('Please enter your name before applying.')
      return
    }

    try {
      await apiRequest(`/${projectId}/apply`, {
        method: 'POST',
        body: JSON.stringify({
          student_id: STUDENT_ID,
          student_name: studentName.trim(),
          student_email: STUDENT_EMAIL,
        }),
      })

      alert('Project application submitted successfully!')
      setRefreshKey((value) => value + 1)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Application failed.')
    }
  }

  async function selectParticipant(application: Application) {
    const project = projects.find((item) => item.id === application.projectId)
    if (!project) return

    if (project.participantIds.includes(application.studentId)) {
      alert('This student is already selected.')
      return
    }

    if (project.participantIds.length >= project.teamSize) {
      alert('The project team is full.')
      return
    }

    try {
      await apiRequest(`/${project.id}/select-team?owner_id=${OWNER_ID}`, {
        method: 'POST',
        body: JSON.stringify({
          student_ids: [...project.participantIds, application.studentId],
        }),
      })

      alert('Participant selected successfully!')
      setRefreshKey((value) => value + 1)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Team selection failed.')
    }
  }

  async function updateProgress(projectId: number, progress: number) {
    const project = projects.find((item) => item.id === projectId)
    if (!project) return

    try {
      await apiRequest(`/${projectId}?owner_id=${OWNER_ID}`, {
        method: 'PATCH',
        body: JSON.stringify({
          progress,
          status:
            progress === 100
              ? 'Completed'
              : project.status === 'Open'
                ? 'In Progress'
                : project.status,
        }),
      })

      setRefreshKey((value) => value + 1)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Progress update failed.')
    }
  }

  async function submitDeliverable() {
    if (
      !studentName.trim() ||
      !submissionProject ||
      !submissionDescription.trim() ||
      !submissionLink.trim()
    ) {
      alert('Please fill in all submission details.')
      return
    }

    const projectId = Number(submissionProject)

    if (!myProjects.some((project) => project.id === projectId)) {
      alert('Only selected team members can submit deliverables.')
      return
    }

    try {
      await apiRequest(`/${projectId}/submissions`, {
        method: 'POST',
        body: JSON.stringify({
          student_id: STUDENT_ID,
          deliverable_title: 'Project Deliverable',
          description: submissionDescription.trim(),
          submission_url: submissionLink.trim(),
        }),
      })

      setSubmissionDescription('')
      setSubmissionLink('')
      alert('Deliverable submitted successfully!')
      setRefreshKey((value) => value + 1)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Submission failed.')
    }
  }

  async function provideFeedback(submission: Submission) {
    const feedback = feedbackText[submission.id]?.trim()

    if (!feedback) {
      alert('Please enter feedback.')
      return
    }

    try {
      await apiRequest(
        `/${submission.projectId}/submissions/${submission.id}?owner_id=${OWNER_ID}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: 'Accepted',
            feedback,
          }),
        }
      )

      setFeedbackText((current) => ({
        ...current,
        [submission.id]: '',
      }))

      alert('Submission reviewed successfully!')
      setRefreshKey((value) => value + 1)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Review failed.')
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

  const cardClass =
    'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-8 text-center text-slate-600">
        Loading academic projects from backend...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mb-7 rounded-2xl bg-gradient-to-r from-blue-950 via-blue-800 to-indigo-700 p-6 text-white shadow-lg md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium text-blue-200">
              STUDENT PROJECT PORTAL
            </p>
            <h1 className="text-2xl font-bold md:text-3xl">
              Academic Projects
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-blue-100">
              Explore projects, build your skills, work with teams and track your progress.
            </p>
          </div>
          <div className="rounded-xl bg-white/10 px-5 py-4 text-center">
            <p className="text-sm text-blue-100">Academic Year</p>
            <p className="text-xl font-bold">2026-2027</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Backend error: {error}
          <button
            onClick={() => setRefreshKey((value) => value + 1)}
            className="ml-3 font-bold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="mb-7 flex flex-wrap gap-3">
        <button
          onClick={() => {
            setActiveTab('Student')
            setSelectedProject(null)
          }}
          className={`rounded-xl px-6 py-3 text-sm font-semibold ${
            activeTab === 'Student'
              ? 'bg-blue-700 text-white shadow-md'
              : 'border border-slate-200 bg-white text-slate-600'
          }`}
        >
          🎓 Student View
        </button>
        <button
          onClick={() => {
            setActiveTab('TPO')
            setSelectedProject(null)
          }}
          className={`rounded-xl px-6 py-3 text-sm font-semibold ${
            activeTab === 'TPO'
              ? 'bg-blue-700 text-white shadow-md'
              : 'border border-slate-200 bg-white text-slate-600'
          }`}
        >
          🛠️ TPO View
        </button>
        <button
          onClick={() => setRefreshKey((value) => value + 1)}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600"
        >
          ↻ Refresh Data
        </button>
      </div>

      {activeTab === 'Student' ? (
        <div className="space-y-7">
          <div className={cardClass}>
            <h2 className="mb-4 text-lg font-bold text-slate-800">
              Student Information
            </h2>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Student Name
            </label>
            <input
              value={studentName}
              onChange={(event) => setStudentName(event.target.value)}
              className={`${inputClass} max-w-xl`}
              placeholder="Enter your full name"
            />
            <p className="mt-2 text-xs text-slate-500">
              Temporary integration account: student ID {STUDENT_ID}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <p className="text-sm text-blue-700">Available Projects</p>
              <h3 className="mt-2 text-3xl font-bold text-blue-950">
                {publishedProjects.length}
              </h3>
            </div>
            <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
              <p className="text-sm text-green-700">My Applications</p>
              <h3 className="mt-2 text-3xl font-bold text-green-950">
                {myApplications.length}
              </h3>
            </div>
            <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
              <p className="text-sm text-purple-700">My Team Projects</p>
              <h3 className="mt-2 text-3xl font-bold text-purple-950">
                {myProjects.length}
              </h3>
            </div>
          </div>

          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              Discover Academic Projects
            </h2>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="🔍 Search by title, domain or technology..."
              className={`${inputClass} mb-5 max-w-xl`}
            />

            {publishedProjects.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">
                  No published projects found. Ask the TPO to publish a project.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {publishedProjects.map((project) => (
                  <div key={project.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex justify-between gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {project.domain}
                      </span>
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        Published
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">
                      {project.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-6 text-slate-500">
                      {project.description}
                    </p>
                    <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
                      <p><strong>Technologies:</strong> {project.technologies}</p>
                      <p><strong>Team Size:</strong> {project.teamSize}</p>
                      <p><strong>Deadline:</strong> {project.deadline}</p>
                      <p><strong>Duration:</strong> {project.duration}</p>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setSelectedProject(project)}
                        className="rounded-xl border border-blue-200 px-3 py-2.5 text-sm font-semibold text-blue-700"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => applyProject(project.id)}
                        className="rounded-xl bg-green-600 px-3 py-2.5 text-sm font-semibold text-white"
                      >
                        Apply / Join
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {selectedProject && (
            <section className={`${cardClass} border-blue-200`}>
              <div className="mb-5 flex justify-between gap-3">
                <h2 className="text-xl font-bold text-slate-800">
                  {selectedProject.title}
                </h2>
                <button
                  onClick={() => setSelectedProject(null)}
                  className="rounded-lg bg-slate-100 px-4 py-2 text-sm"
                >
                  ✕ Close
                </button>
              </div>
              <p className="mb-5 text-slate-600">{selectedProject.description}</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['Domain', selectedProject.domain],
                  ['Technologies', selectedProject.technologies],
                  ['Required Skills', selectedProject.skills],
                  ['Team Size', String(selectedProject.teamSize)],
                  ['Duration', selectedProject.duration],
                  ['Eligibility', selectedProject.eligibility],
                  ['Mentor', selectedProject.mentor],
                  ['Deliverables', selectedProject.deliverables],
                  ['Deadline', selectedProject.deadline],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">{value || 'Not specified'}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              My Project Applications
            </h2>
            {myApplications.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">No applications submitted yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {myApplications.map((application) => (
                  <div key={application.id} className={`${cardClass} flex flex-wrap justify-between gap-3`}>
                    <div>
                      <h3 className="font-bold text-slate-800">
                        {projects.find((p) => p.id === application.projectId)?.title}
                      </h3>
                      <p className="text-sm text-slate-500">{application.studentName}</p>
                    </div>
                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                      {application.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              My Project Team & Progress
            </h2>
            {myProjects.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">
                  You have not been selected for any project team yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {myProjects.map((project) => (
                  <div key={project.id} className={cardClass}>
                    <h3 className="text-lg font-bold">{project.title}</h3>
                    <p className="mt-3 text-sm text-slate-600">
                      <strong>Team Members:</strong> {project.participants.join(', ')}
                    </p>
                    <div className="mt-4 flex justify-between text-sm">
                      <strong>Project Progress</strong>
                      <strong className="text-blue-700">{project.progress}%</strong>
                    </div>
                    <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: `${project.progress}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-xl font-bold text-slate-800">
              Submit Project Deliverables
            </h2>
            <p className="mb-4 text-sm text-slate-500">
              Only selected team members can submit project work.
            </p>
            <div className={`${cardClass} max-w-2xl space-y-4`}>
              <div>
                <label className="mb-2 block text-sm font-semibold">Select Project</label>
                <select
                  value={submissionProject}
                  onChange={(event) => setSubmissionProject(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select your selected project</option>
                  {myProjects.map((project) => (
                    <option key={project.id} value={project.id}>{project.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold">Submission Description</label>
                <textarea
                  value={submissionDescription}
                  onChange={(event) => setSubmissionDescription(event.target.value)}
                  placeholder="Describe your project submission..."
                  className={inputClass}
                  rows={4}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold">Project / GitHub Link</label>
                <input
                  type="url"
                  value={submissionLink}
                  onChange={(event) => setSubmissionLink(event.target.value)}
                  placeholder="https://github.com/your-project"
                  className={inputClass}
                />
              </div>
              <button onClick={submitDeliverable} className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white">
                Submit Deliverable →
              </button>
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              My Submission Feedback
            </h2>
            {mySubmissions.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">No submissions available.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {mySubmissions.map((submission) => (
                  <div key={submission.id} className={cardClass}>
                    <h3 className="font-bold">
                      {projects.find((p) => p.id === submission.projectId)?.title}
                    </h3>
                    <p className="mt-3 text-sm text-slate-600">
                      <strong>Submission:</strong> {submission.description}
                    </p>
                    <p className="mt-2 break-all text-sm text-blue-600">
                      <strong>Link:</strong> {submission.link}
                    </p>
                    <p className="mt-3 text-sm">
                      <strong>Status:</strong> {submission.status}
                    </p>
                    <div className="mt-4 rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-semibold uppercase text-slate-500">TPO Feedback</p>
                      <p className="mt-1 text-sm text-slate-700">
                        {submission.feedback || 'Feedback pending'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-7">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              TPO Academic Project Management
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage projects, applications, teams, progress and student submissions.
            </p>
          </div>

          {/* CREATE NEW PROJECT */}
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Create New Academic Project
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add a project opportunity for students.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProjectForm((value) => !value)}
                className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
              >
                {showProjectForm ? '✕ Close Form' : '+ Create New Project'}
              </button>
            </div>

            {showProjectForm && (
              <form onSubmit={createProject} className="mt-6 space-y-5 border-t border-slate-100 pt-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">Project Title *</label>
                    <input
                      required
                      value={projectForm.title}
                      onChange={(event) => setProjectForm({ ...projectForm, title: event.target.value })}
                      className={inputClass}
                      placeholder="Enter project title"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">Domain *</label>
                    <input
                      required
                      value={projectForm.domain}
                      onChange={(event) => setProjectForm({ ...projectForm, domain: event.target.value })}
                      className={inputClass}
                      placeholder="e.g. Web Development"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">Technologies *</label>
                    <input
                      required
                      value={projectForm.technologies}
                      onChange={(event) => setProjectForm({ ...projectForm, technologies: event.target.value })}
                      className={inputClass}
                      placeholder="e.g. React, Python, FastAPI"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">Required Skills *</label>
                    <input
                      required
                      value={projectForm.required_skills}
                      onChange={(event) => setProjectForm({ ...projectForm, required_skills: event.target.value })}
                      className={inputClass}
                      placeholder="e.g. HTML, CSS, JavaScript"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">Team Size *</label>
                    <input
                      required
                      type="number"
                      min="1"
                      max="100"
                      value={projectForm.team_size}
                      onChange={(event) => setProjectForm({ ...projectForm, team_size: Number(event.target.value) })}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">Duration *</label>
                    <input
                      required
                      value={projectForm.duration}
                      onChange={(event) => setProjectForm({ ...projectForm, duration: event.target.value })}
                      className={inputClass}
                      placeholder="e.g. 8 weeks"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">Eligibility *</label>
                    <input
                      required
                      value={projectForm.eligibility}
                      onChange={(event) => setProjectForm({ ...projectForm, eligibility: event.target.value })}
                      className={inputClass}
                      placeholder="e.g. B.Tech CSE students"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">Mentor *</label>
                    <input
                      required
                      value={projectForm.mentor}
                      onChange={(event) => setProjectForm({ ...projectForm, mentor: event.target.value })}
                      className={inputClass}
                      placeholder="Enter mentor name"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">Project Description *</label>
                  <textarea
                    required
                    rows={4}
                    value={projectForm.description}
                    onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })}
                    className={inputClass}
                    placeholder="Describe the project, its goals and scope..."
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">Deliverables *</label>
                  <textarea
                    required
                    rows={3}
                    value={projectForm.deliverables}
                    onChange={(event) => setProjectForm({ ...projectForm, deliverables: event.target.value })}
                    className={inputClass}
                    placeholder="e.g. Project proposal, source code, final report"
                  />
                </div>

                <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={projectForm.is_published}
                    onChange={(event) => setProjectForm({ ...projectForm, is_published: event.target.checked })}
                    className="h-4 w-4 accent-blue-700"
                  />
                  Publish this project immediately (students can discover it)
                </label>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={creatingProject}
                    className="rounded-xl bg-green-600 px-6 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {creatingProject ? 'Creating Project...' : '✓ Create Project'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProjectForm(emptyProjectForm)
                      setShowProjectForm(false)
                    }}
                    className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <p className="text-sm text-blue-700">Total Projects</p>
              <h3 className="mt-2 text-3xl font-bold">{projects.length}</h3>
            </div>
            <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
              <p className="text-sm text-green-700">Published Projects</p>
              <h3 className="mt-2 text-3xl font-bold">
                {projects.filter((p) => p.isPublished).length}
              </h3>
            </div>
            <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
              <p className="text-sm text-purple-700">Total Participants</p>
              <h3 className="mt-2 text-3xl font-bold">
                {projects.reduce((total, p) => total + p.participants.length, 0)}
              </h3>
            </div>
          </div>

          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">Project Applications</h2>
            {applications.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">No applications received yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.map((application) => (
                  <div key={application.id} className={cardClass}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold">{application.studentName}</h3>
                        <p className="mt-1 text-sm text-slate-500">
                          Applied for: {projects.find((p) => p.id === application.projectId)?.title}
                        </p>
                      </div>
                      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                        {application.status}
                      </span>
                    </div>
                    {application.status === 'Applied' && (
                      <button
                        onClick={() => selectParticipant(application)}
                        className="mt-4 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white"
                      >
                        ✓ Select Participant
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              Project Teams & Progress
            </h2>
            <div className="space-y-4">
              {projects.map((project) => (
                <div key={project.id} className={cardClass}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold">{project.title}</h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {project.domain} · {project.duration}
                      </p>
                    </div>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {project.participants.length}/{project.teamSize} Members
                    </span>
                  </div>
                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-semibold">Team Members</p>
                    <p className="mt-2 text-sm text-slate-600">
                      {project.participants.length > 0
                        ? project.participants.join(', ')
                        : 'No participants selected yet'}
                    </p>
                  </div>
                  <div className="mt-5 flex justify-between text-sm">
                    <label className="font-semibold">Project Progress</label>
                    <span className="font-bold text-blue-700">{project.progress}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={project.progress}
                    disabled={['Completed', 'Cancelled'].includes(project.status)}
                    onChange={(event) => updateProgress(project.id, Number(event.target.value))}
                    className="mt-3 w-full cursor-pointer accent-blue-700"
                  />
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-blue-600" style={{ width: `${project.progress}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Status: {project.status}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-bold text-slate-800">
              Review Project Submissions
            </h2>
            <p className="mb-4 text-sm text-slate-500">
              Check student work and provide feedback.
            </p>
            {submissions.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">No deliverables submitted yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {submissions.map((submission) => (
                  <div key={submission.id} className={cardClass}>
                    <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                      Student Submission
                    </span>
                    <h3 className="mt-3 text-lg font-bold">
                      {projects.find((p) => p.id === submission.projectId)?.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Submitted by: {submission.studentName}
                    </p>
                    <div className="mt-4 rounded-xl bg-slate-50 p-4">
                      <p className="text-sm font-semibold">Description</p>
                      <p className="mt-1 text-sm text-slate-600">{submission.description}</p>
                    </div>
                    {submission.link && (
                      <p className="mt-4 text-sm">
                        <strong>Submission Link: </strong>
                        <a href={submission.link} target="_blank" rel="noreferrer" className="break-all text-blue-600 underline">
                          View Submission ↗
                        </a>
                      </p>
                    )}
                    <p className="mt-3 text-sm">
                      <strong>Current Status:</strong> {submission.status}
                    </p>
                    <div className="mt-4 rounded-xl border border-slate-100 p-4">
                      <p className="text-sm font-semibold">Current Feedback</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {submission.feedback || 'No feedback yet'}
                      </p>
                    </div>
                    {submission.status === 'Pending' && (
                      <div className="mt-4">
                        <label className="mb-2 block text-sm font-semibold">Enter Feedback</label>
                        <textarea
                          value={feedbackText[submission.id] || ''}
                          onChange={(event) =>
                            setFeedbackText((current) => ({
                              ...current,
                              [submission.id]: event.target.value,
                            }))
                          }
                          placeholder="Write feedback for the student..."
                          className={inputClass}
                          rows={3}
                        />
                        <button
                          onClick={() => provideFeedback(submission)}
                          className="mt-3 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white"
                        >
                          Submit Review →
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default AcademicProjects
