
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../services/api'

// Collects the TPO account and college details across registration steps.
function TPORegistration() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)

  // Account information
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [designation, setDesignation] = useState('')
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
  const [departments, setDepartments] = useState('')
  const [graduationYears, setGraduationYears] = useState('')
  const [placementEmail, setPlacementEmail] = useState('')
  const [placementPhone, setPlacementPhone] = useState('')
  const [verificationDocument, setVerificationDocument] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Validates account passwords and advances to the college details step.
  const handleAccountSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setStep(2)
  }

  // Handles submission of the college details step.
  const handleCollegeSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    const departmentList = departments.split(',').map((item) => item.trim()).filter(Boolean)
    const yearList = graduationYears.split(',').map((item) => item.trim()).filter(Boolean)
    const parsedYears = yearList.map(Number)
    if (!departmentList.length) {
      setError('Enter at least one department.')
      return
    }
    if (!parsedYears.length || parsedYears.some((year) => !Number.isInteger(year) || year < 2000 || year > 2100)) {
      setError('Enter valid graduation years between 2000 and 2100.')
      return
    }
    if (verificationDocument && (
      verificationDocument.type !== 'application/pdf'
      || verificationDocument.size > 5 * 1024 * 1024
    )) {
      setError('Verification documents must be PDF files no larger than 5 MB.')
      return
    }
    setSaving(true)
    try {
      const formData = new FormData()
      formData.append('full_name', fullName.trim())
      formData.append('email', email.trim())
      formData.append('phone', phone.trim())
      formData.append('password', password)
      formData.append('college_name', collegeName.trim())
      formData.append('college_type', collegeType)
      if (website.trim()) formData.append('website', website.trim())
      if (collegeCode.trim()) formData.append('college_code', collegeCode.trim())
      formData.append('university_name', university.trim())
      formData.append('address', address.trim())
      formData.append('city', city.trim())
      formData.append('state', state.trim())
      formData.append('designation', designation.trim())
      departmentList.forEach((department) => formData.append('departments', department))
      parsedYears.forEach((year) => formData.append('graduation_years', String(year)))
      formData.append('placement_office_email', placementEmail.trim())
      formData.append('placement_office_phone', placementPhone.trim())
      if (verificationDocument) formData.append('verification_document', verificationDocument)

      await apiFetch('/api/v1/auth/register/tpo', {
        method: 'POST',
        body: formData,
      })
      navigate('/login', {
        state: { registered: true, pendingVerification: true },
      })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Registration failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl p-8">

        <h2 className="text-2xl font-bold text-slate-800">
          TPO Registration
        </h2>

        <p className="text-slate-500 mt-2">
          Step {step} of 2 — {step === 1 ? 'Account Information' : 'College Information'}
        </p>

        <div className="w-full bg-slate-200 rounded-full h-2 mt-5 mb-8">
          <div
            className={`bg-blue-950 h-2 rounded-full transition-all ${step === 1 ? 'w-1/2' : 'w-full'}`}
          ></div>
        </div>

        {step === 1 && (
          <form onSubmit={handleAccountSubmit} className="space-y-5">
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div>
              <label className="block text-sm font-semibold mb-2">Full Name *</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                maxLength={150}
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
                minLength={7}
                maxLength={20}
                placeholder="Enter your phone number"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Designation *</label>
              <input
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                required
                maxLength={150}
                placeholder="Training and Placement Officer"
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
                minLength={8}
                maxLength={128}
                pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}"
                title="Use 8-128 characters with uppercase and lowercase letters, a number, and a symbol."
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
                minLength={8}
                maxLength={128}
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
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div>
              <label className="block text-sm font-semibold mb-2">College Name *</label>
              <input
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                required
                maxLength={200}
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
                maxLength={50}
                placeholder="Enter college code (optional)"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Departments *</label>
              <input
                value={departments}
                onChange={(e) => setDepartments(e.target.value)}
                required
                placeholder="Computer Science, Electronics"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Graduation Years *</label>
              <input
                value={graduationYears}
                onChange={(e) => setGraduationYears(e.target.value)}
                required
                placeholder="2027, 2028"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Placement Office Email *</label>
              <input
                type="email"
                value={placementEmail}
                onChange={(e) => setPlacementEmail(e.target.value)}
                required
                placeholder="placement@college.edu"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Placement Office Phone *</label>
              <input
                type="tel"
                value={placementPhone}
                onChange={(e) => setPlacementPhone(e.target.value)}
                required
                maxLength={20}
                placeholder="+1 415 555 0100"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Verification Document (PDF, max 5 MB)</label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setVerificationDocument(e.target.files?.[0] ?? null)}
                className="w-full rounded-lg border px-4 py-3"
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
                disabled={saving}
                className="w-1/2 bg-blue-950 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Registering...' : 'Create TPO Account'}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-700 hover:underline">
            Sign in
          </Link>
        </p>

      </div>
    </div>
  )
}

export default TPORegistration
