import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getHRInternship } from '../internshipApi'
import type { Internship } from '../types'

export default function InternshipDetails() {
  const { id } = useParams()
  const [item, setItem] = useState<Internship | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        if (!id) throw new Error('Internship ID is missing.')
        setItem(await getHRInternship(Number(id)))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load internship.')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [id])

  if (loading) return <p className="p-6 text-gray-500">Loading internship...</p>
  if (error || !item) return <p className="m-6 rounded-lg bg-red-50 p-4 text-red-700">{error || 'Internship not found.'}</p>

  const details = [
    ['Organization', item.organization],
    ['Domain', item.domain],
    ['Duration', item.duration],
    ['Work Mode', item.work_mode],
    ['Location', item.location],
    ['Start Date', item.start_date],
    ['End Date', item.end_date],
    ['Application Deadline', item.application_deadline],
    ['Stipend', item.stipend == null ? 'Not specified' : String(item.stipend)],
    ['Application Method', item.application_method],
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{item.title}</h1>
          <p className="mt-1 text-sm text-gray-500">Internship details and requirements</p>
        </div>
        <Link to="/internships/hr" className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50">Back to Dashboard</Link>
      </div>

      <section className="rounded-xl border bg-white p-5 shadow-sm md:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Overview</h2>
          <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">{item.status}</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label}>
              <p className="text-xs font-medium uppercase text-gray-500">{label}</p>
              <p className="mt-1 text-sm font-medium text-gray-900">{value || 'Not specified'}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 border-t pt-5">
          <h3 className="font-semibold text-gray-900">Description</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{item.description}</p>
        </div>
        <div className="mt-6 border-t pt-5">
          <h3 className="font-semibold text-gray-900">Required Skills</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {item.required_skills?.length ? item.required_skills.map((skill) => (
              <span key={skill} className="rounded-full bg-purple-50 px-3 py-1 text-xs text-purple-700">{skill}</span>
            )) : <p className="text-sm text-gray-500">No specific skills listed.</p>}
          </div>
        </div>
        <div className="mt-6 border-t pt-5">
          <h3 className="font-semibold text-gray-900">Eligibility</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">{item.eligibility}</p>
        </div>
        {item.status === 'DRAFT' && (
          <div className="mt-6">
            <Link to={`/internships/${item.id}/edit`} className="inline-block rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-800">Edit Draft</Link>
          </div>
        )}
        {item.status === 'OPEN' && (
          <div className="mt-6">
            <Link to={`/internships/${item.id}/applicants`} className="inline-block rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-800">View Applicants</Link>
          </div>
        )}
      </section>
    </div>
  )
}
