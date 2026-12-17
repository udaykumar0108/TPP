import { useNavigate } from 'react-router-dom'
import InternshipForm from '../components/InternshipForm'
import { createInternship } from '../internshipApi'
import type { InternshipFormData } from '../types'

export default function CreateInternship() {
  const navigate = useNavigate()

  async function handleCreate(data: InternshipFormData) {
    const created = await createInternship(data)
    navigate(`/internships/${created.id}`)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Create Internship</h1>
        <p className="mt-1 text-sm text-gray-500">Enter the internship details below. You can publish it after saving the draft.</p>
      </div>
      <div className="rounded-xl border bg-white p-5 shadow-sm md:p-7">
        <InternshipForm
          submitLabel="Save as Draft"
          onSubmit={handleCreate}
          onCancel={() => navigate('/internships/hr')}
        />
      </div>
    </div>
  )
}
