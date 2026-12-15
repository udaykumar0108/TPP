
import { useLocation, useNavigate } from 'react-router-dom'

interface Company {
  id: number
  name: string
  industry: string
  location: string
  description: string
  status: string
}

function CompanyDetails() {
  const navigate = useNavigate()
  const location = useLocation()

  const company = location.state as Company | null

  if (!company) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-3xl rounded-xl bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-800">
            Company details not found
          </h2>
          <button
            onClick={() => navigate('/companies')}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
          >
            Back to Companies
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-4xl">
        <button
          onClick={() => navigate('/companies')}
          className="mb-6 font-semibold text-blue-600 hover:text-blue-800"
        >
          ← Back to Companies
        </button>

        <div className="rounded-xl border bg-white p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                {company.name}
              </h1>
              <p className="mt-2 text-blue-600">
                {company.industry}
              </p>
            </div>

            <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
              {company.status}
            </span>
          </div>

          <div className="mt-8 border-t pt-6">
            <h2 className="text-xl font-bold text-slate-800">
              Company Information
            </h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-sm text-slate-500">Company Name</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {company.name}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Industry</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {company.industry}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Location</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {company.location}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Verification Status</p>
                <p className="mt-1 font-semibold text-green-700">
                  {company.status}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-sm text-slate-500">About Company</p>
              <p className="mt-2 leading-7 text-slate-700">
                {company.description}
              </p>
            </div>
          </div>

          <div className="mt-8 border-t pt-6">
  <button
    type="button"
    onClick={() => navigate('/companies')}
    className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
  >
    Back to Company Directory
  </button>
</div>
        </div>
      </div>
    </div>
  )
}

export default CompanyDetails
