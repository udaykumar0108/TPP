import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import InternshipForm from '../components/InternshipForm'
import { getHRInternship, updateInternship } from '../internshipApi'
import type { Internship, InternshipFormData } from '../types'

export default function EditInternship() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [internship, setInternship] = useState<Internship | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        if (!id) throw new Error('Internship ID is missing.')
        const data = await getHRInternship(Number(id))
        setInternship(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load internship.')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [id])

  async function handleUpdate(data: InternshipFormData) {
    if (!id) throw new Error('Internship ID is missing.')
    await updateInternship(Number(id), data)
    navigate('/internships/hr')
  }

  if (loading) return <p className="p-6 text-gray-500">Loading internship...</p>

  if (error || !internship) {
    return <div className="m-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error || 'Internship not found.'}</div>
  }

  if (internship.status !== 'DRAFT') {
    return (
      <div className="m-6 rounded-lg border bg-white p-6">
        <h1 className="text-xl font-bold">Editing unavailable</h1>
        <p className="mt-2 text-sm text-gray-600">Only draft internships can be edited.</p>
        <button onClick={() => navigate('/internships/hr')}
          className="mt-4 rounded-lg bg-purple-700 px-4 py-2 text-white">Back to Dashboard</button>
      </div>
    )
  }

  const initialData: InternshipFormData = {
    title: internship.title,
    organization: internship.organization,
    description: internship.description,
    domain: internship.domain,
    required_skills: internship.required_skills ?? [],
    duration: internship.duration,
    start_date: internship.start_date,
    end_date: internship.end_date,
    work_mode: internship.work_mode,
    location: internship.location,
    stipend: internship.stipend ?? null,
    eligibility: internship.eligibility,
    application_deadline: internship.application_deadline,
    application_method: internship.application_method,
    external_application_url: internship.external_application_url ?? '',
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Edit Internship</h1>
        <p className="mt-1 text-sm text-gray-500">Update your draft internship details.</p>
      </div>
      <div className="rounded-xl border bg-white p-5 shadow-sm md:p-7">
        <InternshipForm
          initialData={initialData}
          submitLabel="Save Changes"
          onSubmit={handleUpdate}
          onCancel={() => navigate('/internships/hr')}
        />
      </div>
    </div>
  )
}
