
import { useState } from 'react'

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
  participants: string[]
  progress: number
}

type Application = {
  id: number
  projectId: number
  studentName: string
  status: string
}

type Submission = {
  id: number
  projectId: number
  studentName: string
  description: string
  link: string
  feedback: string
}

function AcademicProjects() {
  const [activeTab, setActiveTab] = useState('Student')

  const [projects, setProjects] = useState<Project[]>([
    {
      id: 1,
      title: 'Student Management System',
      description: 'Develop a system to manage student records and academic details.',
      domain: 'Web Development',
      technologies: 'React, Node.js, MySQL',
      skills: 'React, JavaScript, Database',
      teamSize: 4,
      duration: '8 Weeks',
      eligibility: 'BTech students',
      mentor: 'Dr. Ramesh',
      deliverables: 'Working application and project report',
      deadline: '2027-01-15',
      status: 'Published',
      participants: [],
      progress: 0,
    },
    {
      id: 2,
      title: 'AI Based Attendance System',
      description: 'Create an attendance system using face recognition.',
      domain: 'Artificial Intelligence',
      technologies: 'Python, OpenCV, Machine Learning',
      skills: 'Python, AI, Computer Vision',
      teamSize: 3,
      duration: '10 Weeks',
      eligibility: 'BTech CSE and AI students',
      mentor: 'Dr. Priya',
      deliverables: 'AI application and project documentation',
      deadline: '2027-01-20',
      status: 'Published',
      participants: [],
      progress: 0,
    },
    {
      id: 3,
      title: 'Online Shopping Website',
      description: 'Build an online shopping platform with product management.',
      domain: 'Web Development',
      technologies: 'HTML, CSS, React',
      skills: 'HTML, CSS, JavaScript',
      teamSize: 4,
      duration: '6 Weeks',
      eligibility: 'All BTech students',
      mentor: 'Mr. Arun',
      deliverables: 'Website and source code',
      deadline: '2027-01-25',
      status: 'Published',
      participants: [],
      progress: 0,
    },
  ])

  const [applications, setApplications] = useState<Application[]>([])
  const [submissions, setSubmissions] = useState<Submission[]>([])

  const [search, setSearch] = useState('')
  const [studentName, setStudentName] = useState('')
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)

  const [submissionProject, setSubmissionProject] = useState('')
  const [submissionDescription, setSubmissionDescription] = useState('')
  const [submissionLink, setSubmissionLink] = useState('')

  const [feedbackText, setFeedbackText] = useState<Record<number, string>>({})

  const filteredProjects = projects.filter((project) =>
    `${project.title} ${project.domain} ${project.technologies}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const publishedProjects = filteredProjects.filter(
    (project) => project.status === 'Published'
  )

  const myApplications = applications.filter(
    (application) =>
      application.studentName.toLowerCase() === studentName.trim().toLowerCase()
  )

  const myProjects = projects.filter((project) =>
    project.participants.some(
      (participant) =>
        participant.toLowerCase() === studentName.trim().toLowerCase()
    )
  )

  const mySubmissions = submissions.filter(
    (submission) =>
      submission.studentName.toLowerCase() === studentName.trim().toLowerCase()
  )

  function applyProject(projectId: number) {
    if (!studentName.trim()) {
      alert('Please enter your name before applying.')
      return
    }

    const alreadyApplied = applications.some(
      (application) =>
        application.projectId === projectId &&
        application.studentName.toLowerCase() === studentName.trim().toLowerCase()
    )

    if (alreadyApplied) {
      alert('You have already applied for this project.')
      return
    }

    const project = projects.find((item) => item.id === projectId)

    if (!project) return

    if (project.participants.length >= project.teamSize) {
      alert('This project team is already full.')
      return
    }

    setApplications((current) => [
      ...current,
      {
        id: Date.now(),
        projectId,
        studentName: studentName.trim(),
        status: 'Pending',
      },
    ])

    alert('Project application submitted successfully!')
  }

  function selectParticipant(applicationId: number) {
    const application = applications.find((item) => item.id === applicationId)

    if (!application) return

    const project = projects.find((item) => item.id === application.projectId)

    if (!project) return

    if (project.participants.includes(application.studentName)) {
      alert('This student is already selected.')
      return
    }

    if (project.participants.length >= project.teamSize) {
      alert('The project team is full.')
      return
    }

    setProjects((current) =>
      current.map((item) =>
        item.id === project.id
          ? { ...item, participants: [...item.participants, application.studentName] }
          : item
      )
    )

    setApplications((current) =>
      current.map((item) =>
        item.id === applicationId
          ? { ...item, status: 'Selected' }
          : item
      )
    )
  }

  function updateProgress(projectId: number, progress: number) {
    setProjects((current) =>
      current.map((project) =>
        project.id === projectId ? { ...project, progress } : project
      )
    )
  }

  function submitDeliverable() {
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
    const project = projects.find((item) => item.id === projectId)

    if (
      !project ||
      !project.participants.some(
        (participant) =>
          participant.toLowerCase() === studentName.trim().toLowerCase()
      )
    ) {
      alert('Only selected team members can submit deliverables.')
      return
    }

    setSubmissions((current) => [
      ...current,
      {
        id: Date.now(),
        projectId,
        studentName: studentName.trim(),
        description: submissionDescription.trim(),
        link: submissionLink.trim(),
        feedback: '',
      },
    ])

    setSubmissionDescription('')
    setSubmissionLink('')
    alert('Deliverable submitted successfully!')
  }

  function provideFeedback(submissionId: number) {
    const feedback = feedbackText[submissionId]?.trim()

    if (!feedback) {
      alert('Please enter feedback.')
      return
    }

    setSubmissions((current) =>
      current.map((submission) =>
        submission.id === submissionId
          ? { ...submission, feedback }
          : submission
      )
    )

    setFeedbackText((current) => ({
      ...current,
      [submissionId]: '',
    }))

    alert('Feedback submitted successfully!')
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

  const cardClass =
    'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">

      {/* Page Header */}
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

          <div className="rounded-xl bg-white/10 px-5 py-4 text-center backdrop-blur">
            <p className="text-sm text-blue-100">Academic Year</p>
            <p className="text-xl font-bold">2026-2027</p>
          </div>
        </div>
      </div>

      {/* Student / TPO Tabs */}
      <div className="mb-7 flex flex-wrap gap-3">
        <button
          onClick={() => {
            setActiveTab('Student')
            setSelectedProject(null)
          }}
          className={`rounded-xl px-6 py-3 text-sm font-semibold transition ${
            activeTab === 'Student'
              ? 'bg-blue-700 text-white shadow-md'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          🎓 Student View
        </button>

        <button
          onClick={() => {
            setActiveTab('TPO')
            setSelectedProject(null)
          }}
          className={`rounded-xl px-6 py-3 text-sm font-semibold transition ${
            activeTab === 'TPO'
              ? 'bg-blue-700 text-white shadow-md'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          🛠️ TPO View
        </button>
      </div>

      {activeTab === 'Student' ? (
        <div className="space-y-7">

          {/* Student Information */}
          <div className={cardClass}>
            <div className="mb-4">
              <h2 className="text-lg font-bold text-slate-800">
                Student Information
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your name to apply for projects and view your activities.
              </p>
            </div>

            <div className="max-w-xl">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Student Name
              </label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={studentName}
                onChange={(event) => setStudentName(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Student Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <p className="text-sm font-medium text-blue-700">Available Projects</p>
              <h3 className="mt-2 text-3xl font-bold text-blue-950">
                {projects.filter((p) => p.status === 'Published').length}
              </h3>
              <p className="mt-1 text-xs text-blue-600">Published projects</p>
            </div>

            <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
              <p className="text-sm font-medium text-green-700">My Applications</p>
              <h3 className="mt-2 text-3xl font-bold text-green-950">
                {myApplications.length}
              </h3>
              <p className="mt-1 text-xs text-green-600">Projects applied for</p>
            </div>

            <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
              <p className="text-sm font-medium text-purple-700">My Team Projects</p>
              <h3 className="mt-2 text-3xl font-bold text-purple-950">
                {myProjects.length}
              </h3>
              <p className="mt-1 text-xs text-purple-600">Selected projects</p>
            </div>
          </div>

          {/* Discover Projects */}
          <section>
            <div className="mb-4">
              <h2 className="text-xl font-bold text-slate-800">
                Discover Academic Projects
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Find projects that match your interests and skills.
              </p>
            </div>

            <div className="mb-5 max-w-xl">
              <input
                type="text"
                placeholder="🔍 Search by title, domain or technology..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className={inputClass}
              />
            </div>

            {publishedProjects.length === 0 ? (
              <div className={`${cardClass} py-10 text-center`}>
                <p className="text-3xl">📂</p>
                <p className="mt-3 font-semibold text-slate-700">
                  No projects found
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Try another search keyword.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {publishedProjects.map((project) => (
                  <div
                    key={project.id}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="mb-4 flex items-start justify-between gap-2">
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
                      <p className="text-slate-600">
                        <strong className="text-slate-800">Technologies:</strong>{' '}
                        {project.technologies}
                      </p>
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">👥 Team Size</span>
                        <strong className="text-slate-800">{project.teamSize}</strong>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">📅 Deadline</span>
                        <strong className="text-slate-800">{project.deadline}</strong>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">⏳ Duration</span>
                        <strong className="text-slate-800">{project.duration}</strong>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setSelectedProject(project)}
                        className="rounded-xl border border-blue-200 px-3 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => applyProject(project.id)}
                        className="rounded-xl bg-green-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                      >
                        Apply / Join
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Project Details */}
          {selectedProject && (
            <section className={`${cardClass} border-blue-200`}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                    Project Details
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-800">
                    {selectedProject.title}
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedProject(null)}
                  className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200"
                >
                  ✕ Close
                </button>
              </div>

              <p className="mb-5 leading-6 text-slate-600">
                {selectedProject.description}
              </p>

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
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">{value}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* My Applications */}
          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              My Project Applications
            </h2>

            {myApplications.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">
                  No applications submitted yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {myApplications.map((application) => {
                  const project = projects.find(
                    (item) => item.id === application.projectId
                  )

                  return (
                    <div
                      key={application.id}
                      className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}
                    >
                      <div>
                        <h3 className="font-bold text-slate-800">{project?.title}</h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {project?.domain}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          application.status === 'Selected'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {application.status}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Team and Progress */}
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
                    <h3 className="text-lg font-bold text-slate-800">
                      {project.title}
                    </h3>
                    <p className="mt-3 text-sm text-slate-600">
                      <strong>Team Members:</strong>{' '}
                      {project.participants.join(', ')}
                    </p>
                    <div className="mt-4 flex justify-between text-sm">
                      <strong className="text-slate-700">Project Progress</strong>
                      <strong className="text-blue-700">{project.progress}%</strong>
                    </div>
                    <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-green-500 transition-all"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Submit Deliverables */}
          <section>
            <h2 className="mb-2 text-xl font-bold text-slate-800">
              Submit Project Deliverables
            </h2>
            <p className="mb-4 text-sm text-slate-500">
              Only selected team members can submit project work.
            </p>

            <div className={`${cardClass} max-w-2xl space-y-4`}>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Select Project
                </label>
                <select
                  value={submissionProject}
                  onChange={(event) => setSubmissionProject(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select your selected project</option>
                  {myProjects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Submission Description
                </label>
                <textarea
                  value={submissionDescription}
                  onChange={(event) => setSubmissionDescription(event.target.value)}
                  placeholder="Describe your project submission..."
                  className={inputClass}
                  rows={4}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Project / GitHub Link
                </label>
                <input
                  type="url"
                  value={submissionLink}
                  onChange={(event) => setSubmissionLink(event.target.value)}
                  placeholder="https://github.com/your-project"
                  className={inputClass}
                />
              </div>

              <button
                onClick={submitDeliverable}
                className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Submit Deliverable →
              </button>
            </div>
          </section>

          {/* Submission Feedback */}
          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              My Submission Feedback
            </h2>

            {mySubmissions.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">
                  No submissions available.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {mySubmissions.map((submission) => {
                  const project = projects.find(
                    (item) => item.id === submission.projectId
                  )

                  return (
                    <div key={submission.id} className={cardClass}>
                      <h3 className="font-bold text-slate-800">
                        {project?.title}
                      </h3>
                      <p className="mt-3 text-sm text-slate-600">
                        <strong>Submission:</strong> {submission.description}
                      </p>
                      <p className="mt-2 break-all text-sm text-blue-600">
                        <strong>Link:</strong> {submission.link}
                      </p>
                      <div className="mt-4 rounded-xl bg-slate-50 p-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          TPO Feedback
                        </p>
                        <p className="mt-1 text-sm text-slate-700">
                          {submission.feedback || 'Feedback pending'}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-7">

          {/* TPO Header */}
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              TPO Academic Project Management
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage applications, project teams, progress and student submissions.
            </p>
          </div>

          {/* TPO Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <p className="text-sm font-medium text-blue-700">Total Projects</p>
              <h3 className="mt-2 text-3xl font-bold text-blue-950">
                {projects.length}
              </h3>
              <p className="mt-1 text-xs text-blue-600">All academic projects</p>
            </div>

            <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
              <p className="text-sm font-medium text-green-700">Published Projects</p>
              <h3 className="mt-2 text-3xl font-bold text-green-950">
                {projects.filter((p) => p.status === 'Published').length}
              </h3>
              <p className="mt-1 text-xs text-green-600">Visible to students</p>
            </div>

            <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
              <p className="text-sm font-medium text-purple-700">Total Participants</p>
              <h3 className="mt-2 text-3xl font-bold text-purple-950">
                {projects.reduce((total, p) => total + p.participants.length, 0)}
              </h3>
              <p className="mt-1 text-xs text-purple-600">Selected team members</p>
            </div>
          </div>

          {/* Applications */}
          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              Project Applications
            </h2>

            {applications.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">
                  No applications received yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.map((application) => {
                  const project = projects.find(
                    (item) => item.id === application.projectId
                  )

                  return (
                    <div key={application.id} className={cardClass}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-slate-800">
                            {application.studentName}
                          </h3>
                          <p className="mt-1 text-sm text-slate-500">
                            Applied for: {project?.title}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            application.status === 'Selected'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}
                        >
                          {application.status}
                        </span>
                      </div>

                      {application.status === 'Pending' && (
                        <button
                          onClick={() => selectParticipant(application.id)}
                          className="mt-4 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                        >
                          ✓ Select Participant
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Project Teams and Progress */}
          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              Project Teams & Progress
            </h2>

            <div className="space-y-4">
              {projects.map((project) => (
                <div key={project.id} className={cardClass}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">
                        {project.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {project.domain} · {project.duration}
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {project.participants.length}/{project.teamSize} Members
                    </span>
                  </div>

                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-700">
                      Team Members
                    </p>
                    <p className="mt-2 text-sm text-slate-600">
                      {project.participants.length > 0
                        ? project.participants.join(', ')
                        : 'No participants selected yet'}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3">
                    <label className="text-sm font-semibold text-slate-700">
                      Project Progress
                    </label>
                    <span className="text-sm font-bold text-blue-700">
                      {project.progress}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={project.progress}
                    onChange={(event) =>
                      updateProgress(project.id, Number(event.target.value))
                    }
                    className="mt-3 w-full cursor-pointer accent-blue-700"
                  />

                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Review Submissions */}
          <section>
            <h2 className="mb-2 text-xl font-bold text-slate-800">
              Review Project Submissions
            </h2>
            <p className="mb-4 text-sm text-slate-500">
              Check student work and provide feedback.
            </p>

            {submissions.length === 0 ? (
              <div className={cardClass}>
                <p className="text-sm text-slate-500">
                  No deliverables submitted yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {submissions.map((submission) => {
                  const project = projects.find(
                    (item) => item.id === submission.projectId
                  )

                  return (
                    <div key={submission.id} className={cardClass}>
                      <div className="mb-4">
                        <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                          Student Submission
                        </span>
                        <h3 className="mt-3 text-lg font-bold text-slate-800">
                          {project?.title}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          Submitted by: {submission.studentName}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-4">
                        <p className="text-sm font-semibold text-slate-700">
                          Description
                        </p>
                        <p className="mt-1 text-sm leading-6 text-slate-600">
                          {submission.description}
                        </p>
                      </div>

                      <p className="mt-4 text-sm">
                        <strong className="text-slate-700">Submission Link: </strong>
                        <a
                          href={submission.link}
                          target="_blank"
                          rel="noreferrer"
                          className="break-all font-medium text-blue-600 underline"
                        >
                          View Submission ↗
                        </a>
                      </p>

                      <div className="mt-4 rounded-xl border border-slate-100 p-4">
                        <p className="text-sm font-semibold text-slate-700">
                          Current Feedback
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          {submission.feedback || 'No feedback yet'}
                        </p>
                      </div>

                      <div className="mt-4">
                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                          Enter Feedback
                        </label>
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
                          onClick={() => provideFeedback(submission.id)}
                          className="mt-3 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                        >
                          Submit Feedback →
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default AcademicProjects
