
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

interface College {
  id: number
  name: string
  location: string
  courses: string[]
  status: string
}

const colleges: College[] = [
  {
    id: 1,
    name: 'ABC Engineering College',
    location: 'Hyderabad, Telangana',
    courses: ['CSE', 'ECE', 'Mechanical'],
    status: 'Verified',
  },
  {
    id: 2,
    name: 'XYZ Institute of Technology',
    location: 'Warangal, Telangana',
    courses: ['CSE', 'IT', 'AI & ML'],
    status: 'Verified',
  },
  {
    id: 3,
    name: 'Sri Venkateswara College',
    location: 'Vijayawada, Andhra Pradesh',
    courses: ['CSE', 'EEE', 'Civil'],
    status: 'Verified',
  },
]

function CollegeDirectory() {
  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('All')
  const navigate = useNavigate()

  const filteredColleges = colleges.filter((college) => {
  const searchText = search.toLowerCase().trim()

  const matchesSearch =
    college.name.toLowerCase().includes(searchText) ||
    college.location.toLowerCase().includes(searchText) ||
    college.courses.some((course) =>
      course.toLowerCase().includes(searchText)
    )

  const matchesLocation =
    location === 'All' || college.location.includes(location)

  return matchesSearch && matchesLocation
})

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">
            College–HR Connection
          </p>

          <h1 className="text-3xl font-bold text-slate-900">
            College Directory
          </h1>

          <p className="mt-2 text-slate-500">
            Discover verified colleges and build industry connections.
          </p>
        </div>

        <div className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row">
          <div className="relative w-full">
  <input
    type="text"
    placeholder="Search colleges, locations, courses..."
    value={search}
    onChange={(event) => setSearch(event.target.value)}
    className="w-full rounded-lg border border-slate-300 px-4 py-3 pr-16 outline-none focus:border-blue-500"
  />

  {search && (
    <button
      type="button"
      onClick={() => setSearch('')}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-blue-600 hover:text-blue-800"
    >
      Clear
    </button>
  )}
</div>

          <select
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className="rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
          >
            <option value="All">All Locations</option>
            <option value="Telangana">Telangana</option>
            <option value="Andhra Pradesh">Andhra Pradesh</option>
          </select>
        </div>

        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">
            Available Colleges
          </h2>

          <span className="text-sm text-slate-500">
            {filteredColleges.length} colleges found
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredColleges.map((college) => (
            <div
              key={college.id}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-4 flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 text-xl font-bold text-blue-700">
                  {college.name.charAt(0)}
                </div>

                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  {college.status}
                </span>
              </div>

              <h3 className="mb-2 text-lg font-bold text-slate-900">
                {college.name}
              </h3>

              <p className="mb-4 text-sm text-slate-500">
                📍 {college.location}
              </p>

              <div className="mb-5 flex flex-wrap gap-2">
                {college.courses.map((course) => (
                  <span
                    key={course}
                    className="rounded-md bg-slate-100 px-3 py-1 text-xs text-slate-600"
                  >
                    {course}
                  </span>
                ))}
              </div>

              <button
  type="button"
  onClick={() =>
    navigate('/colleges/details', { state: college })
  }
  className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700"
>
  View Details
</button>
            </div>
          ))}
        </div>

        {filteredColleges.length === 0 && (
          <div className="rounded-xl bg-white p-10 text-center text-slate-500">
            No colleges found. Try another search.
          </div>
        )}
      </div>
    </div>
  )
}

export default CollegeDirectory
