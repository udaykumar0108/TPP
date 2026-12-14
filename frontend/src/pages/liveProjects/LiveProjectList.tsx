import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import {
  listLiveProjects,
  projectStatusBadgeClass,
  type LiveProject,
  type LiveProjectStatus,
} from '../../services/liveProjectsApi'

export default function LiveProjectList() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [projects, setProjects] = useState<LiveProject[]>([])
  const [search, setSearch] = useState('')
  const [domainFilter, setDomainFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<'' | LiveProjectStatus>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    listLiveProjects()
      .then((items) => {
        if (active) setProjects(items)
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to load live projects.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const domains = useMemo(
    () => [...new Set(projects.map((p) => p.domain).filter(Boolean))].sort(),
    [projects],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return projects.filter((project) => {
      const matchesSearch =
        !term ||
        project.title.toLowerCase().includes(term) ||
        project.clientName.toLowerCase().includes(term) ||
        project.domain.toLowerCase().includes(term) ||
        project.technologies.some((tech) => tech.toLowerCase().includes(term))
      const matchesDomain = !domainFilter || project.domain === domainFilter
      const matchesStatus = !statusFilter || project.status === statusFilter
      return matchesSearch && matchesDomain && matchesStatus
    })
  }, [projects, search, domainFilter, statusFilter])

  const canCreate = user?.role === 'HR' || user?.role === 'TPO' || user?.role === 'PlatformAdmin'

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Live Industry Projects</h1>
          <p className="mt-1 text-sm text-slate-600">
            Explore real-world client projects, apply to teams, track tasks, and submit deliverables.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => navigate('/live-projects/create')}
            className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            + Create Live Project
          </button>
        )}
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search project, client, domain, or tech..."
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
        />

        <select
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
        >
          <option value="">All Domains</option>
          {domains.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as '' | LiveProjectStatus)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Published">Published</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading live projects...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No live industry projects match the selected filters.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((project) => (
            <article
              key={project.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{project.title}</h2>
                    <p className="text-sm font-semibold text-blue-700">
                      {project.clientName} · {project.domain}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${projectStatusBadgeClass(project.status)}`}
                  >
                    {project.status}
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 text-sm text-slate-600">
                  {project.businessDescription}
                </p>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>
                    <dt className="font-semibold text-slate-500">Duration</dt>
                    <dd>{project.duration}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500">Team Size</dt>
                    <dd>
                      {project.teamCount} / {project.teamSize} members
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500">Mentor</dt>
                    <dd>{project.mentorName || 'Assigned by partner'}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500">Completion</dt>
                    <dd>{project.completionPercentage}%</dd>
                  </div>
                </dl>

                {project.technologies.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {project.technologies.slice(0, 6).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${project.completionPercentage}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <Link
                  to={`/live-projects/${project.id}`}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View Details
                </Link>
                {(project.canManage || project.isTeamMember) && (
                  <Link
                    to={`/live-projects/${project.id}/workspace`}
                    className="rounded-lg bg-blue-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Open Workspace
                  </Link>
                )}
                {project.canManage && (
                  <>
                    <Link
                      to={`/live-projects/${project.id}/applications`}
                      className="rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      Applications ({project.applicationCount})
                    </Link>
                    <Link
                      to={`/live-projects/${project.id}/team`}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Team
                    </Link>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
