
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type Job = {
  id: string
  companyName?: string
  company?: string
  title?: string
  description?: string
  category?: string
  employmentType?: string
  workMode?: string
  location?: string
  salary?: string | number
  currency?: string
  skills?: string[] | string
  branches?: string[] | string
  degree?: string[] | string
  graduationYears?: string[] | string
  deadline?: string
  status?: string
  [key: string]: unknown
}

function normalize(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

function getList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map(String)
      .map((item) => item.trim())
      .filter(Boolean)
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  return []
}

function getSavedJobs(): Job[] {
  try {
    const savedJobs = JSON.parse(
      localStorage.getItem('tpp_jobs') || '[]',
    )

    return Array.isArray(savedJobs) ? savedJobs : []
  } catch {
    return []
  }
}

function getMinimumSalary(value: unknown): number | null {
  if (typeof value === 'number') {
    return value > 0 ? value : null
  }

  if (typeof value === 'string') {
    const match = value.match(/\d+(\.\d+)?/)
    return match ? Number(match[0]) : null
  }

  return null
}

function JobSearch() {
  const navigate = useNavigate()

  const [jobs] = useState<Job[]>(getSavedJobs)

  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('')
  const [branch, setBranch] = useState('')
  const [graduationYear, setGraduationYear] = useState('')
  const [minimumSalary, setMinimumSalary] = useState('')

  // Show only published/open jobs.
  const publishedJobs = useMemo(
    () =>
      jobs.filter(
        (job) => normalize(job.status) === 'open',
      ),
    [jobs],
  )

  // Dynamic filter options.
  const locations = [
    ...new Set(
      publishedJobs
        .map((job) => job.location?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ]

  const branches = [
    ...new Set(
      publishedJobs.flatMap((job) => getList(job.branches)),
    ),
  ]

  const graduationYears = [
    ...new Set(
      publishedJobs.flatMap((job) =>
        getList(job.graduationYears),
      ),
    ),
  ].sort()

  // Search and filter jobs.
  const filteredJobs = publishedJobs.filter((job) => {
    const searchableText = Object.values(job)
      .flatMap((value) =>
        Array.isArray(value) ? value : [value],
      )
      .filter(
        (value) =>
          typeof value === 'string' ||
          typeof value === 'number',
      )
      .join(' ')

    const matchesSearch =
      !search.trim() ||
      normalize(searchableText).includes(normalize(search))

    const matchesLocation =
      !location ||
      normalize(job.location) === normalize(location)

    const eligibleBranches = getList(job.branches)
    const eligibleYears = getList(job.graduationYears)

    const matchesBranch =
      !branch ||
      eligibleBranches.some(
        (item) => normalize(item) === normalize(branch),
      )

    const matchesYear =
      !graduationYear ||
      eligibleYears.some(
        (year) => normalize(year) === normalize(graduationYear),
      )

    const salary = getMinimumSalary(job.salary)

    const matchesSalary =
      !minimumSalary ||
      (salary !== null && salary >= Number(minimumSalary))

    return (
      matchesSearch &&
      matchesLocation &&
      matchesBranch &&
      matchesYear &&
      matchesSalary
    )
  })

  const clearFilters = () => {
    setSearch('')
    setLocation('')
    setBranch('')
    setGraduationYear('')
    setMinimumSalary('')
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">

        {/* Page Header */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-blue-600">
            Student Portal / Job Search
          </p>

          <h1 className="text-3xl font-bold text-slate-800">
            Search and Filter Jobs
          </h1>

          <p className="mt-2 text-slate-500">
            Find opportunities based on your preferences and eligibility.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">

          {/* Filters */}
          <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">
                Filters
              </h2>

              <button
                onClick={clearFilters}
                className="text-sm font-semibold text-blue-600 hover:text-blue-800"
              >
                Clear All
              </button>
            </div>

            <div className="space-y-5">

              {/* Location */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Location
                </label>

                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 outline-none focus:border-blue-500"
                >
                  <option value="">All Locations</option>

                  {locations.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {/* Branch */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Branch
                </label>

                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 outline-none focus:border-blue-500"
                >
                  <option value="">All Branches</option>

                  {branches.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {/* Graduation Year */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Graduation Year
                </label>

                <select
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 outline-none focus:border-blue-500"
                >
                  <option value="">All Years</option>

                  {graduationYears.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              {/* Minimum Salary */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Minimum Salary (LPA)
                </label>

                <input
                  type="number"
                  min="0"
                  value={minimumSalary}
                  onChange={(e) => setMinimumSalary(e.target.value)}
                  placeholder="Example: 5"
                  className="w-full rounded-lg border border-slate-300 p-2 outline-none focus:border-blue-500"
                />
              </div>

            </div>
          </aside>

          {/* Job Results */}
          <section className="lg:col-span-3">

            {/* Search */}
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search job title, company or skills..."
              className="mb-5 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
            />

            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm text-slate-500">
                {filteredJobs.length} opportunities found
              </p>

              {(search || location || branch || graduationYear || minimumSalary) && (
                <button
                  onClick={clearFilters}
                  className="text-sm font-medium text-blue-600 hover:text-blue-800"
                >
                  Reset Filters
                </button>
              )}
            </div>

            <div className="space-y-4">

              {filteredJobs.map((job) => {
                const companyName =
                  job.companyName ||
                  job.company ||
                  'Company not specified'

                const skills = getList(job.skills)
                const eligibleBranches = getList(job.branches)

                return (
                  <div
                    key={job.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-bold text-slate-800">
                          {job.title || 'Untitled Job'}
                        </h3>

                        <p className="mt-1 text-slate-500">
                          {companyName}
                        </p>
                      </div>

                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        Published
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
                      {job.location && (
                        <span>📍 {job.location}</span>
                      )}

                      {job.employmentType && (
                        <span>💼 {job.employmentType}</span>
                      )}

                      {job.workMode && (
                        <span>🏢 {job.workMode}</span>
                      )}

                      {job.salary && (
                        <span>
                          💰 {job.currency || 'INR'} {job.salary}
                        </span>
                      )}
                    </div>

                    {eligibleBranches.length > 0 && (
                      <div className="mt-3">
                        <p className="mb-2 text-xs font-medium text-slate-500">
                          Eligible Branches
                        </p>

                        <div className="flex flex-wrap gap-2">
                          {eligibleBranches.map((item) => (
                            <span
                              key={item}
                              className="rounded-full bg-purple-50 px-3 py-1 text-xs text-purple-700"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    {job.deadline && (
                      <p className="mt-4 text-sm text-slate-500">
                        Application Deadline: {job.deadline}
                      </p>
                    )}

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <button
                        onClick={() =>
                          navigate('/jobs/student-details', {
                            state: { job },
                          })
                        }
                        className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                      >
                        View Job Details
                      </button>
                    </div>
                  </div>
                )
              })}

              {/* No Matching Jobs */}
              {filteredJobs.length === 0 && publishedJobs.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                  <h3 className="font-semibold text-slate-700">
                    No Matching Jobs Found
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Try changing or clearing your filters.
                  </p>

                  <button
                    onClick={clearFilters}
                    className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Clear Filters
                  </button>
                </div>
              )}

              {/* No Published Jobs */}
              {publishedJobs.length === 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                  <h3 className="font-semibold text-slate-700">
                    No Published Jobs Available
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    There are currently no open job opportunities.
                    Please check again later.
                  </p>
                </div>
              )}

            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default JobSearch
