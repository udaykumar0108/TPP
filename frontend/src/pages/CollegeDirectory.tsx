
import { useMemo, useState } from 'react'
import HRSidebar from './HRSidebar'
import './CollegeDirectory.css'

type College = {
  id: number
  name: string
  location: string
  type: string
  departments: string[]
  graduationYears: number[]
  website: string
  email: string
  phone: string
  description: string
}

const initialColleges: College[] = [
  {
    id: 1,
    name: 'Andhra University',
    location: 'Visakhapatnam',
    type: 'Government',
    departments: ['CSE', 'ECE', 'EEE', 'Mechanical', 'Civil'],
    graduationYears: [2026, 2027, 2028],
    website: 'https://www.andhrauniversity.edu.in',
    email: 'info@example.com',
    phone: '9876543210',
    description: 'Sample college record for College Directory testing.',
  },
  {
    id: 2,
    name: 'Private Engineering College - Vijayawada',
    location: 'Vijayawada',
    type: 'Private',
    departments: ['CSE', 'IT', 'ECE', 'AI & ML'],
    graduationYears: [2026, 2027],
    website: 'https://example.com',
    email: 'contact@example.com',
    phone: '9876501234',
    description: 'Sample private college record for demonstration.',
  },
  {
    id: 3,
    name: 'Deemed University - Guntur',
    location: 'Guntur',
    type: 'Deemed',
    departments: ['CSE', 'ECE', 'MBA', 'Mechanical'],
    graduationYears: [2027, 2028],
    website: 'https://example.com',
    email: 'office@example.com',
    phone: '9876512345',
    description: 'Sample deemed university record for demonstration.',
  },
]

function CollegeDirectory() {
  const [colleges] = useState<College[]>(initialColleges)
  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('')
  const [type, setType] = useState('')
  const [department, setDepartment] = useState('')
  const [graduationYear, setGraduationYear] = useState('')
  const [selectedCollege, setSelectedCollege] = useState<College | null>(null)
  const [connectedIds, setConnectedIds] = useState<number[]>([])

  const locations = [...new Set(colleges.map((college) => college.location))]
  const types = [...new Set(colleges.map((college) => college.type))]
  const departments = [...new Set(colleges.flatMap((college) => college.departments))]
  const years = [...new Set(colleges.flatMap((college) => college.graduationYears))].sort()

  const filteredColleges = useMemo(() => {
    return colleges.filter((college) => {
      const matchesSearch = college.name.toLowerCase().includes(search.toLowerCase())
      const matchesLocation = !location || college.location === location
      const matchesType = !type || college.type === type
      const matchesDepartment = !department || college.departments.includes(department)
      const matchesYear =
        !graduationYear || college.graduationYears.includes(Number(graduationYear))

      return (
        matchesSearch &&
        matchesLocation &&
        matchesType &&
        matchesDepartment &&
        matchesYear
      )
    })
  }, [colleges, search, location, type, department, graduationYear])

  const sendConnectionRequest = (id: number) => {
    setConnectedIds((previous) =>
      previous.includes(id) ? previous : [...previous, id],
    )
  }

  const clearFilters = () => {
    setSearch('')
    setLocation('')
    setType('')
    setDepartment('')
    setGraduationYear('')
  }

  return (
    <div className="college-directory-page">
      <HRSidebar
        activePage="colleges"
        className="college-sidebar"
      />

      <main className="college-main">
        <header className="college-header">
          <div>
            <h1>College Directory</h1>
            <p>Search, filter and connect with colleges.</p>
          </div>
          <div className="college-user">
            <strong>HR Admin</strong>
            <span>Company Account</span>
          </div>
        </header>

        <section className="college-summary">
          <div>
            <span>Total Colleges</span>
            <h2>{colleges.length}</h2>
          </div>
          <div>
            <span>Filtered Results</span>
            <h2>{filteredColleges.length}</h2>
          </div>
          <div>
            <span>Connection Requests</span>
            <h2>{connectedIds.length}</h2>
          </div>
        </section>

        <section className="college-filter-card">
          <div className="college-section-heading">
            <div>
              <h2>Find Colleges</h2>
              <p>Use the filters to find suitable colleges.</p>
            </div>
            <button className="college-clear-button" onClick={clearFilters}>
              Clear Filters
            </button>
          </div>

          <div className="college-filter-grid">
            <input
              type="search"
              placeholder="Search college name..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select value={location} onChange={(event) => setLocation(event.target.value)}>
              <option value="">All Locations</option>
              {locations.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>

            <select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="">All College Types</option>
              {types.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>

            <select value={department} onChange={(event) => setDepartment(event.target.value)}>
              <option value="">All Departments</option>
              {departments.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>

            <select
              value={graduationYear}
              onChange={(event) => setGraduationYear(event.target.value)}
            >
              <option value="">All Graduation Years</option>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </div>
        </section>

        <section className="college-list-section">
          <div className="college-section-heading">
            <div>
              <h2>Available Colleges</h2>
              <p>{filteredColleges.length} college(s) found</p>
            </div>
          </div>

          {filteredColleges.length === 0 ? (
            <div className="college-empty">
              No colleges found. Try changing your search or filters.
            </div>
          ) : (
            <div className="college-grid">
              {filteredColleges.map((college) => (
                <article className="college-card" key={college.id}>
                  <div className="college-card-top">
                    <div className="college-avatar">
                      {college.name.charAt(0)}
                    </div>
                    <span className="college-type">{college.type}</span>
                  </div>

                  <h3>{college.name}</h3>
                  <p className="college-location">📍 {college.location}</p>

                  <div className="college-tags">
                    {college.departments.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>

                  <p className="college-years">
                    Graduation: {college.graduationYears.join(', ')}
                  </p>

                  <div className="college-card-actions">
                    <button
                      className="college-view-button"
                      onClick={() => setSelectedCollege(college)}
                    >
                      View Details
                    </button>
                    <button
                      className="college-connect-button"
                      disabled={connectedIds.includes(college.id)}
                      onClick={() => sendConnectionRequest(college.id)}
                    >
                      {connectedIds.includes(college.id) ? 'Request Sent' : 'Connect'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {selectedCollege && (
          <div className="college-modal-overlay" onClick={() => setSelectedCollege(null)}>
            <section
              className="college-details-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="college-details-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="college-modal-close"
                onClick={() => setSelectedCollege(null)}
                aria-label="Close details"
              >
                ×
              </button>

              <h2 id="college-details-title">{selectedCollege.name}</h2>
              <p className="college-modal-type">{selectedCollege.type}</p>

              <div className="college-detail-row">
                <strong>Location:</strong>
                <span>{selectedCollege.location}</span>
              </div>
              <div className="college-detail-row">
                <strong>Departments:</strong>
                <span>{selectedCollege.departments.join(', ')}</span>
              </div>
              <div className="college-detail-row">
                <strong>Graduation Years:</strong>
                <span>{selectedCollege.graduationYears.join(', ')}</span>
              </div>
              <div className="college-detail-row">
                <strong>Website:</strong>
                <span>{selectedCollege.website}</span>
              </div>
              <div className="college-detail-row">
                <strong>Email:</strong>
                <span>{selectedCollege.email}</span>
              </div>
              <div className="college-detail-row">
                <strong>Phone:</strong>
                <span>{selectedCollege.phone}</span>
              </div>

              <p className="college-description">{selectedCollege.description}</p>

              <button
                className="college-connect-button modal-connect"
                disabled={connectedIds.includes(selectedCollege.id)}
                onClick={() => sendConnectionRequest(selectedCollege.id)}
              >
                {connectedIds.includes(selectedCollege.id)
                  ? 'Request Sent'
                  : 'Send Connection Request'}
              </button>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}

export default CollegeDirectory
