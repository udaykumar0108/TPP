
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

interface Company {
  id: number
  name: string
  industry: string
  location: string
  description: string
  status: string
}

const companies: Company[] = [
  {
    id: 1,
    name: 'ABC Technologies',
    industry: 'Information Technology',
    location: 'Hyderabad, Telangana',
    description: 'Software development and IT services company.',
    status: 'Verified',
  },
  {
    id: 2,
    name: 'Tech Solutions India',
    industry: 'Software Development',
    location: 'Bangalore, Karnataka',
    description: 'Provides software engineering and digital solutions.',
    status: 'Verified',
  },
  {
    id: 3,
    name: 'Innovate Systems',
    industry: 'Artificial Intelligence',
    location: 'Warangal, Telangana',
    description: 'Works on AI, machine learning and technology solutions.',
    status: 'Verified',
  },
  {
    id: 4,
    name: 'Global Digital Services',
    industry: 'Digital Services',
    location: 'Chennai, Tamil Nadu',
    description: 'Offers digital transformation and consulting services.',
    status: 'Verified',
  },
]

function CompanyDirectory() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [locationFilter, setLocationFilter] = useState('All')

  const locations = [
    'All',
    ...new Set(companies.map((company) => company.location)),
  ]

  const filteredCompanies = useMemo(() => {
    return companies.filter((company) => {
      const matchesSearch =
        company.name.toLowerCase().includes(search.toLowerCase()) ||
        company.industry.toLowerCase().includes(search.toLowerCase())

      const matchesLocation =
        locationFilter === 'All' ||
        company.location === locationFilter

      return matchesSearch && matchesLocation
    })
  }, [search, locationFilter])

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-7xl">
        <p className="font-semibold tracking-wide text-blue-600">
          COLLEGE–HR CONNECTION
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Company Directory
        </h1>

        <p className="mt-2 text-slate-500">
          Discover companies and explore industry connections.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <input
            type="text"
            placeholder="Search company or industry..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          />

          <select
            value={locationFilter}
            onChange={(event) => setLocationFilter(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          >
            {locations.map((location) => (
              <option key={location} value={location}>
                {location === 'All' ? 'All Locations' : location}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-6">
          <p className="text-sm font-medium text-slate-600">
            {filteredCompanies.length} companies found
          </p>
        </div>

        {filteredCompanies.length === 0 ? (
          <div className="mt-6 rounded-xl border bg-white p-10 text-center">
            <h2 className="text-lg font-semibold text-slate-800">
              No companies found
            </h2>
            <p className="mt-2 text-slate-500">
              Try another search term or location.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCompanies.map((company) => (
              <div
                key={company.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {company.name}
                    </h2>
                    <p className="mt-2 text-sm text-blue-600">
                      {company.industry}
                    </p>
                  </div>

                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    {company.status}
                  </span>
                </div>

                <p className="mt-4 text-sm text-slate-500">
                  {company.location}
                </p>

                <p className="mt-3 min-h-12 text-sm leading-6 text-slate-600">
                  {company.description}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    navigate('/companies/details', { state: company })
                  }
                  className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700"
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default CompanyDirectory
