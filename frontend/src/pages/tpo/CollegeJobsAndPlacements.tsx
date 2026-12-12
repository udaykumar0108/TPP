import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../services/api'

type Job = {
  id: number
  title: string
  company: string
  location: string | null
  deadline: string | null
  collegeId: number | null
  targetCollegeIds: number[]
}

type Placement = {
  id: number
  studentName: string
  studentEmail: string
  department: string
  graduationYear: string
  jobTitle: string | null
  company: string | null
  appliedAt: string
}

function CollegeJobsAndPlacements() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [placements, setPlacements] = useState<Placement[]>([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [placementsLoading, setPlacementsLoading] = useState(true)
  const [jobsError, setJobsError] = useState('')
  const [placementsError, setPlacementsError] = useState('')

  async function loadJobs() {
    try {
      setJobs(await apiFetch<Job[]>('/api/jobs/active?pageSize=100'))
    } catch (caught) {
      setJobsError(caught instanceof Error ? caught.message : 'Unable to load college opportunities')
    } finally {
      setJobsLoading(false)
    }
  }

  async function loadPlacements() {
    try {
      setPlacements(await apiFetch<Placement[]>('/api/tpo/placements?pageSize=100'))
    } catch (caught) {
      setPlacementsError(caught instanceof Error ? caught.message : 'Unable to load placement records')
    } finally {
      setPlacementsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    apiFetch<Job[]>('/api/jobs/active?pageSize=100')
      .then((availableJobs) => { if (active) setJobs(availableJobs) })
      .catch((caught: unknown) => { if (active) setJobsError(caught instanceof Error ? caught.message : 'Unable to load college opportunities') })
      .finally(() => { if (active) setJobsLoading(false) })
    apiFetch<Placement[]>('/api/tpo/placements?pageSize=100')
      .then((records) => { if (active) setPlacements(records) })
      .catch((caught: unknown) => { if (active) setPlacementsError(caught instanceof Error ? caught.message : 'Unable to load placement records') })
      .finally(() => { if (active) setPlacementsLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-slate-800">College Jobs & Placements</h1><p className="mt-1 text-slate-500">Active opportunities available to your college and accepted offers recorded for your students.</p></div>
        <Link to="/careers" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Manage jobs</Link>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Active opportunities</h2><button type="button" onClick={() => { setJobsLoading(true); setJobsError(''); void loadJobs() }} className="text-sm text-blue-700 hover:underline">Refresh</button></div>
        {jobsLoading && <p className="mt-4 text-slate-500">Loading opportunities...</p>}
        {jobsError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{jobsError}</p>}
        {!jobsLoading && !jobsError && jobs.length === 0 && <p className="mt-4 text-slate-500">No active opportunities are currently visible to this college.</p>}
        <ul className="mt-3 divide-y divide-slate-100">
          {jobs.map((job) => (
            <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="font-medium text-slate-800">{job.title}</p><p className="text-sm text-slate-500">{job.company} · {job.location ?? 'Location not provided'} · Deadline: {job.deadline ?? 'Not provided'}</p></div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{job.collegeId === null ? 'Global' : 'College-specific'}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Accepted placements</h2><button type="button" onClick={() => { setPlacementsLoading(true); setPlacementsError(''); void loadPlacements() }} className="text-sm text-blue-700 hover:underline">Refresh</button></div>
        {placementsLoading && <p className="mt-4 text-slate-500">Loading placement records...</p>}
        {placementsError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{placementsError}</p>}
        {!placementsLoading && !placementsError && placements.length === 0 && <p className="mt-4 text-slate-500">No accepted offers have been recorded for students in this college.</p>}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600"><tr><th className="p-3">Student</th><th className="p-3">Department</th><th className="p-3">Graduation year</th><th className="p-3">Position</th><th className="p-3">Company</th></tr></thead>
            <tbody>
              {placements.map((placement) => <tr key={placement.id} className="border-t border-slate-100"><td className="p-3"><p className="font-medium">{placement.studentName}</p><p className="text-slate-500">{placement.studentEmail}</p></td><td className="p-3">{placement.department}</td><td className="p-3">{placement.graduationYear}</td><td className="p-3">{placement.jobTitle ?? 'Not recorded'}</td><td className="p-3">{placement.company ?? 'Not recorded'}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default CollegeJobsAndPlacements
