
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

interface Company {
  id: number
  name: string
  industry: string
  location: string
  description: string
  status: string
}

interface ConnectionRequest {
  id: number
  organizationName: string
  organizationType: string
  location: string
  collegeName: string
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled'
  requestDate: string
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
  const [connectedCompanies, setConnectedCompanies] = useState<
    ConnectionRequest[]
  >([])

  // Load accepted connection requests
  useEffect(() => {
    const loadConnectedCompanies = () => {
      try {
        const savedRequests = localStorage.getItem('connectionRequests')

        if (savedRequests) {
          const parsedRequests: ConnectionRequest[] =
            JSON.parse(savedRequests)

          const acceptedRequests = parsedRequests.filter(
            (request) =>
              request.status === 'Accepted' &&
              request.organizationName,
          )

          setConnectedCompanies(acceptedRequests)
        } else {
          setConnectedCompanies([])
        }
      } catch {
        setConnectedCompanies([])
      }
    }

    loadConnectedCompanies()

    window.addEventListener('storage', loadConnectedCompanies)

    return () => {
      window.removeEventListener('storage', loadConnectedCompanies)
    }
  }, [])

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
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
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

        {/* Connected Companies */}
        <section className="mt-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Connected Companies
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Organizations whose connection requests have been accepted.
              </p>
            </div>

            <span className="w-fit rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
              {connectedCompanies.length} Connected
            </span>
          </div>

          {connectedCompanies.length === 0 ? (
            <div className="mt-5 rounded-xl border border-slate-200 bg-white p-8 text-center">
              <h3 className="font-semibold text-slate-800">
                No connected companies yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Companies will appear here after you accept their connection requests.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {connectedCompanies.map((request) => (
                <div
                  key={request.id}
                  className="rounded-xl border border-green-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-slate-900">
                      {request.organizationName}
                    </h3>

                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                      Connected
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-slate-600">
                    {request.organizationType || 'Organization'}
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    📍 {request.location || 'Location not available'}
                  </p>

                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="text-xs text-slate-400">
                      Connected College
                    </p>

                    <p className="mt-1 font-medium text-slate-800">
                      {request.collegeName}
                    </p>

                    <p className="mt-3 text-xs text-slate-400">
                      Request Date: {request.requestDate}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Company Directory */}
        <section className="mt-12">
          <h2 className="text-2xl font-bold text-slate-900">
            Explore Companies
          </h2>

          <p className="mt-2 text-slate-500">
            Browse available verified companies.
          </p>

          {/* Search and Location Filter */}
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <input
              type="text"
              placeholder="Search company or industry..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
            />

            <select
              value={locationFilter}
              onChange={(event) =>
                setLocationFilter(event.target.value)
              }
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
              <h3 className="text-lg font-semibold text-slate-800">
                No companies found
              </h3>

              <p className="mt-2 text-slate-500">
                Try another search term or location.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCompanies.map((company) => (
                <div
                  key={company.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">
                        {company.name}
                      </h3>

                      <p className="mt-2 text-sm text-blue-600">
                        {company.industry}
                      </p>
                    </div>

                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                      {company.status}
                    </span>
                  </div>

                  <p className="mt-4 text-sm text-slate-500">
                    📍 {company.location}
                  </p>

                  <p className="mt-3 min-h-12 text-sm leading-6 text-slate-600">
                    {company.description}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      navigate('/companies/details', {
                        state: company,
                      })
                    }
                    className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700"
                  >
                    View Details
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default CompanyDirectory
