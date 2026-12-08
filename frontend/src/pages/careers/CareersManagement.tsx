
import { useState } from 'react'

type Job = {
  id: number
  title: string
  company: string
  location: string
  jobType: string
  salary: string
  eligibility: string
  description: string
  deadline: string
  status: string
}

// Displays job opportunities, status totals, and a text-based job search.
function CareersManagement() {
  const [jobs, setJobs] = useState<Job[]>([
    {
      id: 1,
      title: 'Frontend Developer',
      company: 'Tech Solutions',
      location: 'Hyderabad',
      jobType: 'Full-time',
      salary: '5-7 LPA',
      eligibility: 'B.Tech - CSE / IT',
      description: 'Work on modern web applications using React.',
      deadline: '2026-12-20',
      status: 'Active',
    },
    {
      id: 2,
      title: 'Python Developer',
      company: 'Innovate Technologies',
      location: 'Bangalore',
      jobType: 'Full-time',
      salary: '6-8 LPA',
      eligibility: 'B.Tech - All Branches',
      description: 'Develop backend applications using Python.',
      deadline: '2026-12-25',
      status: 'Active',
    },
    {
      id: 3,
      title: 'Data Analyst Intern',
      company: 'DataWorks',
      location: 'Remote',
      jobType: 'Internship',
      salary: '15,000/month',
      eligibility: 'B.Tech - CSE / IT',
      description: 'Work with datasets and prepare reports.',
      deadline: '2026-12-30',
      status: 'Closed',
    },
  ])

  const [search, setSearch] = useState('')
  

  const [showForm, setShowForm] = useState(false)
  const [editingJobId, setEditingJobId] = useState<number | null>(null)

  const [form, setForm] = useState({
    title: '',
    company: '',
    location: '',
    jobType: 'Full-time',
    salary: '',
    eligibility: '',
    description: '',
    deadline: '',
    status: 'Active',
  })

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = event.target

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }))
  }

  const handleAddJob = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const newJob: Job = {
      id: editingJobId ?? (
        jobs.length
          ? Math.max(...jobs.map((job) => job.id)) + 1
          : 1
      ),
      ...form,
    }

    if (editingJobId !== null) {
      setJobs((previousJobs) =>
        previousJobs.map((job) =>
          job.id === editingJobId ? { ...newJob, id: editingJobId } : job
        )
      )
    } else {
      setJobs((previousJobs) => [...previousJobs, newJob])
    }

    setForm({
      title: '',
      company: '',
      location: '',
      jobType: 'Full-time',
      salary: '',
      eligibility: '',
      description: '',
      deadline: '',
      status: 'Active',
    })
    setEditingJobId(null)
    setShowForm(false)
  }

  const handleEditJob = (job: Job) => {
    setForm({
      title: job.title,
      company: job.company,
      location: job.location,
      jobType: job.jobType,
      salary: job.salary,
      eligibility: job.eligibility,
      description: job.description,
      deadline: job.deadline,
      status: job.status,
    })

    setEditingJobId(job.id)
    setShowForm(true)
  }

  const handleDeleteJob = (id: number) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this job?'
    )

    if (confirmDelete) {
      setJobs((previousJobs) =>
        previousJobs.filter((job) => job.id !== id)
      )
    }
  }

  const handleToggleJobStatus = (id: number) => {
    setJobs((previousJobs) =>
      previousJobs.map((job) =>
        job.id === id
          ? {
              ...job,
              status: job.status === 'Active' ? 'Closed' : 'Active',
            }
          : job
      )
    )
  }

  const filteredJobs = jobs.filter((job) =>
    `${job.title} ${job.company} ${job.location}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">
          Job Openings & Career Opportunities
        </h2>
        <p className="text-slate-500 mt-1">
          Manage job opportunities and help students find their careers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm text-slate-500">Total Jobs</p>
          <h3 className="text-2xl font-bold mt-2">{jobs.length}</h3>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm text-slate-500">Active Jobs</p>
          <h3 className="text-2xl font-bold mt-2">
            {jobs.filter((job) => job.status === 'Active').length}
          </h3>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm text-slate-500">Closed Jobs</p>
          <h3 className="text-2xl font-bold mt-2">
            {jobs.filter((job) => job.status === 'Closed').length}
          </h3>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <h3 className="text-lg font-semibold text-slate-800">
            Available Job Openings
          </h3>

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by job, company or location..."
            className="border border-slate-300 rounded-lg px-4 py-2 w-full sm:w-80"
          />
        </div>

        {filteredJobs.length === 0 ? (
          <p className="text-slate-500">No matching jobs found.</p>
        ) : (
          <>
            <div className="mb-6 flex justify-end">
              <button
                onClick={() => setShowForm(!showForm)}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
              >
                {showForm ? 'Cancel' : '+ Add New Job'}
              </button>
            </div>
            {showForm && (
              <form
                onSubmit={handleAddJob}
                className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h2 className="mb-4 text-xl font-semibold">
                  {editingJobId !== null ? 'Edit Job' : 'Add New Job'}
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Job Title"
                    required
                    className="rounded-lg border p-3"
                  />

                  <input
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    placeholder="Company Name"
                    required
                    className="rounded-lg border p-3"
                  />

                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="Location"
                    required
                    className="rounded-lg border p-3"
                  />

                  <select
                    name="jobType"
                    value={form.jobType}
                    onChange={handleChange}
                    className="rounded-lg border p-3"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Internship">Internship</option>
                  </select>

                  <input
                    name="salary"
                    value={form.salary}
                    onChange={handleChange}
                    placeholder="Salary (e.g. 5-7 LPA)"
                    required
                    className="rounded-lg border p-3"
                  />

                  <input
                    name="eligibility"
                    value={form.eligibility}
                    onChange={handleChange}
                    placeholder="Eligibility"
                    required
                    className="rounded-lg border p-3"
                  />

                  <input
                    type="date"
                    name="deadline"
                    value={form.deadline}
                    onChange={handleChange}
                    required
                    className="rounded-lg border p-3"
                  />

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="rounded-lg border p-3"
                  >
                    <option value="Active">Active</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Job Description"
                  required
                  rows={4}
                  className="mt-4 w-full rounded-lg border p-3"
                />

                <button
                  type="submit"
                  className="mt-4 rounded-lg bg-green-600 px-5 py-2 text-white hover:bg-green-700"
                >
                  {editingJobId !== null ? 'Update Job' : 'Create Job'}
                </button>
              </form>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredJobs.map((job) => (
              <div
                key={job.id}
                className="border border-slate-200 rounded-xl p-5"
              >
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <h4 className="font-semibold text-lg text-slate-800">
                      {job.title}
                    </h4>
                    <p className="text-blue-600 font-medium mt-1">
                      {job.company}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span className={`text-xs font-medium px-3 py-1 rounded-full ${
                      job.status === 'Active'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {job.status}
                    </span>
                    <button
                      onClick={() => handleEditJob(job)}
                      className="rounded-lg bg-amber-500 px-4 py-2 text-white hover:bg-amber-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteJob(job.id)}
                      className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => handleToggleJobStatus(job.id)}
                      className={`rounded-lg px-4 py-2 text-white ${
                        job.status === 'Active'
                          ? 'bg-orange-500 hover:bg-orange-600'
                          : 'bg-green-600 hover:bg-green-700'
                      }`}
                    >
                      {job.status === 'Active' ? 'Close Job' : 'Publish Job'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 text-sm text-slate-600">
                  <p>📍 {job.location}</p>
                  <p>💼 {job.jobType}</p>
                  <p>💰 {job.salary}</p>
                  <p>📅 Deadline: {job.deadline}</p>
                </div>

                <p className="text-sm text-slate-600 mt-4">
                  {job.description}
                </p>

                <p className="text-sm text-slate-500 mt-2">
                  Eligibility: {job.eligibility}
                </p>
              </div>
            ))}
          </div>
          </>
        )}
      </div>
    </div>
  )
}

export default CareersManagement
