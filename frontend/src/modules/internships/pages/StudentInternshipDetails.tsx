import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { applyForInternship, getStudentInternship } from '../internshipApi'
import type { Internship } from '../types'

export default function StudentInternshipDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [item, setItem] = useState<Internship | null>(null)
  const [loading, setLoading] = useState(true)
  const [applying, setApplying] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function load() {
      try {
        if (!id) throw new Error('Internship ID is missing.')
        setItem(await getStudentInternship(Number(id)))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load internship.')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [id])

  async function handleApply() {
    if (!id) return
    try {
      setApplying(true)
      setError('')
      await applyForInternship(Number(id))
      setMessage('Your application has been submitted successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.')
    } finally {
      setApplying(false)
    }
  }

  if (loading) return <p className="p-6 text-gray-500">Loading internship...</p>
  if (error && !item) return <div className="m-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>
  if (!item) return <p className="p-6 text-gray-500">Internship not found.</p>

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
      <Link to="/student/internships" className="text-sm font-medium text-purple-700 hover:underline">? Back to internships</Link>
      <section className="rounded-xl border bg-white p-5 shadow-sm md:p-7">
        <h1 className="text-2xl font-bold text-gray-900">{item.title}</h1>
        <p className="mt-2 font-medium text-purple-700">{item.organization}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div><p className="text-xs text-gray-500">Domain</p><p className="mt-1 text-sm">{item.domain}</p></div>
          <div><p className="text-xs text-gray-500">Duration</p><p className="mt-1 text-sm">{item.duration}</p></div>
          <div><p className="text-xs text-gray-500">Work Mode</p><p className="mt-1 text-sm">{item.work_mode}</p></div>
          <div><p className="text-xs text-gray-500">Location</p><p className="mt-1 text-sm">{item.location}</p></div>
          <div><p className="text-xs text-gray-500">Start Date</p><p className="mt-1 text-sm">{item.start_date}</p></div>
          <div><p className="text-xs text-gray-500">End Date</p><p className="mt-1 text-sm">{item.end_date}</p></div>
          <div><p className="text-xs text-gray-500">Stipend</p><p className="mt-1 text-sm">{item.stipend == null ? 'Not specified' : item.stipend}</p></div>
          <div><p className="text-xs text-gray-500">Application Deadline</p><p className="mt-1 text-sm">{item.application_deadline}</p></div>
        </div>
        <div className="mt-6 border-t pt-5">
          <h2 className="font-semibold">Description</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{item.description}</p>
        </div>
        <div className="mt-6 border-t pt-5">
          <h2 className="font-semibold">Required Skills</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {item.required_skills?.length ? item.required_skills.map((skill) => <span key={skill} className="rounded-full bg-purple-50 px-3 py-1 text-xs text-purple-700">{skill}</span>) : <span className="text-sm text-gray-500">Not specified</span>}
          </div>
        </div>
        <div className="mt-6 border-t pt-5">
          <h2 className="font-semibold">Eligibility</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">{item.eligibility}</p>
        </div>

        {error && <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {message && <p className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

        <div className="mt-6">
          {item.application_method === 'EXTERNAL' && item.external_application_url ? (
            <a href={item.external_application_url} target="_blank" rel="noreferrer" className="inline-block rounded-lg bg-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-800">Apply on External Website</a>
          ) : (
            <button onClick={() => void handleApply()} disabled={applying || Boolean(message)}
              className="rounded-lg bg-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50">
              {applying ? 'Submitting...' : message ? 'Application Submitted' : 'Apply Now'}
            </button>
          )}
          <button onClick={() => navigate('/student/internships/applications')} className="ml-3 rounded-lg border px-4 py-2.5 text-sm hover:bg-gray-50">My Applications</button>
        </div>
      </section>
    </div>
  )
}
