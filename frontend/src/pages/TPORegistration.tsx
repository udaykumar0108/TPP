
import { useState } from 'react'

function TPORegistration() {
  const [step, setStep] = useState(1)

  // Account information
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // College information
  const [collegeName, setCollegeName] = useState('')
  const [website, setWebsite] = useState('')
  const [collegeType, setCollegeType] = useState('')
  const [address, setAddress] = useState('')
  const [state, setState] = useState('')
  const [city, setCity] = useState('')
  const [university, setUniversity] = useState('')
  const [collegeCode, setCollegeCode] = useState('')
  const [institutionEmail, setInstitutionEmail] = useState('')

  const handleAccountSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (password !== confirmPassword) {
      alert('Passwords do not match')
      return
    }

    setStep(2)
  }

  const handleCollegeSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    alert('College information completed! Next, we will add placement information.')
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl p-8">

        <h1 className="text-2xl font-bold text-slate-800">
          TPO Registration
        </h1>

        <p className="text-slate-500 mt-2">
          Step {step} of 5 — {step === 1 ? 'Account Information' : 'College Information'}
        </p>

        <div className="w-full bg-slate-200 rounded-full h-2 mt-5 mb-8">
          <div
            className={`bg-blue-950 h-2 rounded-full ${step === 1 ? 'w-1/5' : 'w-2/5'}`}
          ></div>
        </div>

        {step === 1 && (
          <form onSubmit={handleAccountSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold mb-2">Full Name *</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="Enter your full name"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Official Email *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Enter your official email"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Phone Number *</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                placeholder="Enter your phone number"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Password *</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Create a password"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Confirm Password *</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Confirm your password"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-950 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg"
            >
              Continue
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleCollegeSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold mb-2">College Name *</label>
              <input
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                required
                placeholder="Enter college name"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">College Website</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://www.example.edu"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">College Type *</label>
              <select
                value={collegeType}
                onChange={(e) => setCollegeType(e.target.value)}
                required
                className="w-full border rounded-lg px-4 py-3"
              >
                <option value="">Select college type</option>
                <option>Engineering</option>
                <option>Arts and Science</option>
                <option>Polytechnic</option>
                <option>Management</option>
                <option>University</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">College Address *</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                placeholder="Enter complete college address"
                className="w-full border rounded-lg px-4 py-3"
                rows={3}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">State *</label>
              <input
                value={state}
                onChange={(e) => setState(e.target.value)}
                required
                placeholder="Enter state"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">City *</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                placeholder="Enter city"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">University Affiliation *</label>
              <input
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                required
                placeholder="Enter affiliated university"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">College Code</label>
              <input
                value={collegeCode}
                onChange={(e) => setCollegeCode(e.target.value)}
                placeholder="Enter college code (optional)"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Institution Email</label>
              <input
                type="email"
                value={institutionEmail}
                onChange={(e) => setInstitutionEmail(e.target.value)}
                placeholder="Enter institution email (optional)"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-1/2 border border-slate-300 text-slate-700 font-semibold py-3 rounded-lg"
              >
                Back
              </button>

              <button
                type="submit"
                className="w-1/2 bg-blue-950 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg"
              >
                Continue
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <a href="/login.html" className="font-semibold text-blue-700 hover:underline">
            Sign in
          </a>
        </p>

      </div>
    </div>
  )
}

export default TPORegistration
