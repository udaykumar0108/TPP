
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

const sampleJobs: Job[] = [
  {
    id: 1,
    title: 'Frontend Developer',
    company: 'Tech Solutions',
    location: 'Hyderabad',
    jobType: 'Full-time',
    salary: '5-7 LPA',
    eligibility: 'B.Tech CSE/IT',
    description: 'Looking for a frontend developer with React knowledge.',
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
    eligibility: 'B.Tech All Branches',
    description: 'Looking for candidates with Python programming skills.',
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
    eligibility: 'B.Tech CSE/IT',
    description: 'Assist the data team with analysis and reporting.',
    deadline: '2026-12-30',
    status: 'Closed',
  },
]

function JobOpportunities() {
  const [jobs] = useState<Job[]>(sampleJobs)
  const [search, setSearch] = useState('')
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)

  const filteredJobs = jobs.filter((job) =>
    `${job.title} ${job.company} ${job.location}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Job Opportunities
        </h1>
        <p className="mt-1 text-slate-500">
          Explore job openings and find your next opportunity.
        </p>
      </div>

      <input
        type="text"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search by job title, company or location..."
        className="w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-blue-500"
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {filteredJobs.filter((job) => job.status === 'Active').map((job) => (
          <div
            key={job.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-xl font-semibold text-slate-800">
              {job.title}
            </h2>

            <p className="mt-1 font-medium text-blue-600">
              {job.company}
            </p>

            <div className="mt-4 space-y-2 text-sm text-slate-600">
              <p>Location: {job.location}</p>
              <p>Job Type: {job.jobType}</p>
              <p>Salary: {job.salary}</p>
              <p>Eligibility: {job.eligibility}</p>
              <p>Application Deadline: {job.deadline}</p>
            </div>

            <p className="mt-4 text-sm text-slate-600">
              {job.description}
            </p>

            <button
              onClick={() => setSelectedJob(job)}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
            >
              View Details
            </button>
          </div>
        ))}
      </div>

      {selectedJob && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-800">
                {selectedJob.title}
              </h2>
              <p className="mt-1 font-medium text-blue-600">
                {selectedJob.company}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedJob(null)}
              className="text-slate-500 hover:text-slate-700"
            >
              Close
            </button>
          </div>
          <p className="mt-4 text-sm text-slate-600">
            {selectedJob.description}
          </p>
        </div>
      )}

      {filteredJobs.filter((job) => job.status === 'Active').length === 0 && (
        <p className="rounded-lg bg-white p-6 text-center text-slate-500">
          No active jobs found.
        </p>
      )}
    </div>
  )
}

export default JobOpportunities
