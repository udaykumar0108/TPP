
import { useLocation, useNavigate } from 'react-router-dom'

interface College {
  id: number
  name: string
  location: string
  courses: string[]
  status: string
}

function CollegeDetails() {
  const navigate = useNavigate()
  const location = useLocation()

  const college = location.state as College | null

  if (!college) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6">
        <h2 className="mb-3 text-2xl font-bold text-slate-800">
          College details not found
        </h2>

        <button
          onClick={() => navigate('/colleges')}
          className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
        >
          Back to College Directory
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-5xl">

        <button
          onClick={() => navigate('/colleges')}
          className="mb-6 font-semibold text-blue-600 hover:text-blue-800"
        >
          ← Back to Colleges
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-xl bg-blue-100 text-3xl font-bold text-blue-700">
                {college.name.charAt(0)}
              </div>

              <h1 className="text-3xl font-bold text-slate-900">
                {college.name}
              </h1>

              <p className="mt-2 text-slate-500">
                📍 {college.location}
              </p>
            </div>

            <span className="h-fit rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
              {college.status}
            </span>
          </div>

          <hr className="my-6 border-slate-200" />

          <section className="mb-8">
            <h2 className="mb-3 text-xl font-bold text-slate-800">
              About College
            </h2>

            <p className="leading-7 text-slate-600">
              {college.name} is an educational institution located in{' '}
              {college.location}. Explore its available courses and
              opportunities to build industry connections.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="mb-4 text-xl font-bold text-slate-800">
              Available Courses
            </h2>

            <div className="flex flex-wrap gap-3">
              {college.courses.map((course) => (
                <span
                  key={course}
                  className="rounded-lg bg-blue-50 px-4 py-2 font-medium text-blue-700"
                >
                  {course}
                </span>
              ))}
            </div>
          </section>

          <hr className="my-6 border-slate-200" />

          <button
  type="button"
  onClick={() =>
    navigate('/colleges/send-request', { state: college })
  }
  className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
>
  Send Connection Request
</button>

        </div>
      </div>
    </div>
  )
}

export default CollegeDetails
