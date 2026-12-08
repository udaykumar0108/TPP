
import { useState } from 'react'

// Collects and displays college, address, and placement contact information.
function CollegeProfile() {
  const [message, setMessage] = useState('')

  // Reads submitted form fields and reports completion in the demo UI.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const collegeData = Object.fromEntries(formData.entries())

    console.log('College Profile:', collegeData)
    setMessage('College profile form completed. Backend integration is next.')
  }

  const inputClass =
    'w-full border border-slate-300 rounded-lg p-3 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500'

  return (
    <div className="max-w-5xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">
          College Profile
        </h2>
        <p className="text-slate-500 mt-1">
          Manage your college information and placement details.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <section>
          <h3 className="text-lg font-semibold mb-4">
            Basic Information
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label>
              College Name *
              <input
                name="collegeName"
                required
                placeholder="Enter college name"
                className={inputClass}
              />
            </label>

            <label>
              College Website
              <input
                name="website"
                type="url"
                placeholder="https://example.com"
                className={inputClass}
              />
            </label>

            <label>
              College Type *
              <select name="collegeType" required className={inputClass}>
                <option value="">Select type</option>
                <option value="Government">Government</option>
                <option value="Private">Private</option>
                <option value="Autonomous">Autonomous</option>
                <option value="Deemed">Deemed University</option>
              </select>
            </label>

            <label>
              Affiliated University
              <input
                name="university"
                placeholder="Enter university name"
                className={inputClass}
              />
            </label>
          </div>
        </section>

        <hr />

        <section>
          <h3 className="text-lg font-semibold mb-4">
            Address Information
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="md:col-span-2">
              College Address *
              <textarea
                name="address"
                required
                rows={3}
                placeholder="Enter complete address"
                className={inputClass}
              />
            </label>

            <label>
              City *
              <input
                name="city"
                required
                placeholder="Enter city"
                className={inputClass}
              />
            </label>

            <label>
              State *
              <input
                name="state"
                required
                placeholder="Enter state"
                className={inputClass}
              />
            </label>
          </div>
        </section>

        <hr />

        <section>
          <h3 className="text-lg font-semibold mb-4">
            Placement Information
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label>
              Departments
              <input
                name="departments"
                placeholder="CSE, ECE, EEE, Mechanical"
                className={inputClass}
              />
            </label>

            <label>
              Graduation Years
              <input
                name="graduationYears"
                placeholder="2026, 2027, 2028"
                className={inputClass}
              />
            </label>

            <label>
              Placement Contact Name
              <input
                name="placementContact"
                placeholder="Enter contact person"
                className={inputClass}
              />
            </label>

            <label>
              Placement Contact Email
              <input
                name="placementEmail"
                type="email"
                placeholder="placement@college.edu"
                className={inputClass}
              />
            </label>

            <label>
              Placement Contact Phone
              <input
                name="placementPhone"
                type="tel"
                placeholder="Enter phone number"
                className={inputClass}
              />
            </label>
          </div>
        </section>

        {message && (
          <p className="text-green-700 bg-green-50 p-3 rounded-lg">
            {message}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
          >
            Save College Profile
          </button>
        </div>
      </form>
    </div>
  )
}

export default CollegeProfile
