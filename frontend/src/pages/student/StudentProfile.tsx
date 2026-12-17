
import { useEffect, useState } from 'react'
import { apiFetch, apiFetchBlob, apiUpload } from '../../services/api'

type StudentProfileData = {
  id: number
  fullName: string
  email: string
  phone: string
  dateOfBirth: string | null
  gender: string | null
  address: string | null
  college: string | null
  rollNumber: string | null
  department: string
  graduationYear: string
  degree: string | null
  cgpa: string | null
  skills: string | null
  projects: string | null
  certifications: string | null
  internship: string | null
  resumeFileName: string | null
}

type ApprovedCollege = { id: number; college_name: string }

function StudentProfile() {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [colleges, setColleges] = useState<ApprovedCollege[]>([])
  const [resumeFileName, setResumeFileName] = useState('')

  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    college: '',
    rollNumber: '',
    department: '',
    graduationYear: '',
    degree: '',
    cgpa: '',
    skills: '',
    projects: '',
    certifications: '',
    internship: '',
  })

  const [resume, setResume] = useState<File | null>(null)

  useEffect(() => {
    apiFetch<StudentProfileData>('/api/students/me/profile')
      .then((data) => {
        setResumeFileName(data.resumeFileName ?? '')
        setProfile({
          fullName: data.fullName,
          email: data.email,
          phone: data.phone ?? '',
          dateOfBirth: data.dateOfBirth ?? '',
          gender: data.gender ?? '',
          address: data.address ?? '',
          college: data.college ?? '',
          rollNumber: data.rollNumber ?? '',
          department: data.department ?? '',
          graduationYear: data.graduationYear ?? '',
          degree: data.degree ?? '',
          cgpa: data.cgpa ?? '',
          skills: data.skills ?? '',
          projects: data.projects ?? '',
          certifications: data.certifications ?? '',
          internship: data.internship ?? '',
        })
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Unable to load profile'))
      .finally(() => setLoading(false))
    apiFetch<ApprovedCollege[]>('/api/v1/colleges/approved')
      .then(setColleges)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Unable to load approved colleges'))
  }, [])

  // Updates one profile field while preserving the other entered values.
  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target
    setProfile((current) => ({ ...current, [name]: value }))
  }

  // Prevents page reload and reports the current profile and resume in the demo.
  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await apiFetch<StudentProfileData>('/api/students/me/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      })
      if (resume) {
        const uploaded = await apiUpload<{ resumeFileName: string }>('/api/students/me/resume', resume)
        setResumeFileName(uploaded.resumeFileName)
      }
      setMessage(resume ? 'Profile and resume saved successfully.' : 'Profile saved successfully.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save profile')
    }
  }

  async function downloadResume() {
    setError('')
    try {
      const blob = await apiFetchBlob('/api/students/me/resume')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = resumeFileName || 'resume.pdf'
      link.click()
      URL.revokeObjectURL(url)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to download resume')
    }
  }

  const completedFields = Object.values(profile).filter(
    (value) => value.trim() !== ''
  ).length

  const completion = Math.round(
    ((completedFields + (resume ? 1 : 0)) / (Object.keys(profile).length + 1)) * 100
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">
          Student Profile
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Manage your personal, academic and professional information.
        </p>
      </div>
      {loading && <p className="text-slate-500">Loading student profile...</p>}
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800">Profile Completion</h3>
          <span className="font-bold text-blue-600">{completion}%</span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${completion}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Complete your details to improve your placement opportunities.
        </p>
      </div>

      {message && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </p>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-5 text-lg font-bold text-slate-800">
            1. Personal Information
          </h3>

          <div className="grid gap-4 md:grid-cols-2">
            <input
              name="fullName"
              value={profile.fullName}
              onChange={handleChange}
              placeholder="Full Name"
              required
              className="rounded-lg border border-slate-300 p-3"
            />

            <label className="text-sm text-slate-600">
              Email address (managed by your college)
              <input
                name="email"
                type="email"
                value={profile.email}
                readOnly
                required
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-slate-600"
              />
            </label>

            <input
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              placeholder="Phone Number"
              className="rounded-lg border border-slate-300 p-3"
            />

            <input
              name="dateOfBirth"
              type="date"
              value={profile.dateOfBirth}
              onChange={handleChange}
              className="rounded-lg border border-slate-300 p-3"
            />

            <select
              name="gender"
              value={profile.gender}
              onChange={handleChange}
              className="rounded-lg border border-slate-300 p-3"
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>

            <textarea
              name="address"
              value={profile.address}
              onChange={handleChange}
              placeholder="Address"
              rows={2}
              className="rounded-lg border border-slate-300 p-3"
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-5 text-lg font-bold text-slate-800">
            2. Education Details
          </h3>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-600">
              College
              <select
                name="college"
                value={profile.college}
                onChange={handleChange}
                disabled={Boolean(profile.college)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 disabled:bg-slate-50"
              >
                <option value="">Select an approved college</option>
                {profile.college && !colleges.some((college) => college.college_name === profile.college) && (
                  <option value={profile.college}>{profile.college} (assigned)</option>
                )}
                {colleges.map((college) => (
                  <option key={college.id} value={college.college_name}>{college.college_name}</option>
                ))}
              </select>
            </label>

            <input
              name="rollNumber"
              value={profile.rollNumber}
              onChange={handleChange}
              placeholder="College roll number"
              required={Boolean(profile.college)}
              className="rounded-lg border border-slate-300 p-3"
            />

            <input
              name="department"
              value={profile.department}
              onChange={handleChange}
              placeholder="Department"
              required={Boolean(profile.college)}
              className="rounded-lg border border-slate-300 p-3"
            />

            <input
              name="degree"
              value={profile.degree}
              onChange={handleChange}
              placeholder="Degree"
              className="rounded-lg border border-slate-300 p-3"
            />

            <input
              name="graduationYear"
              value={profile.graduationYear}
              onChange={handleChange}
              placeholder="Graduation Year"
              required={Boolean(profile.college)}
              className="rounded-lg border border-slate-300 p-3"
            />

            <input
              name="cgpa"
              value={profile.cgpa}
              onChange={handleChange}
              placeholder="CGPA"
              className="rounded-lg border border-slate-300 p-3"
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-5 text-lg font-bold text-slate-800">
            3. Skills
          </h3>

          <textarea
            name="skills"
            value={profile.skills}
            onChange={handleChange}
            placeholder="Example: Java, Python, React, SQL, Communication"
            rows={3}
            className="w-full rounded-lg border border-slate-300 p-3"
          />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-5 text-lg font-bold text-slate-800">
            4. Projects
          </h3>

          <textarea
            name="projects"
            value={profile.projects}
            onChange={handleChange}
            placeholder="Describe your academic or personal projects..."
            rows={4}
            className="w-full rounded-lg border border-slate-300 p-3"
          />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-5 text-lg font-bold text-slate-800">
            5. Certifications
          </h3>

          <textarea
            name="certifications"
            value={profile.certifications}
            onChange={handleChange}
            placeholder="Enter your certifications..."
            rows={3}
            className="w-full rounded-lg border border-slate-300 p-3"
          />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-5 text-lg font-bold text-slate-800">
            6. Internship Experience
          </h3>

          <textarea
            name="internship"
            value={profile.internship}
            onChange={handleChange}
            placeholder="Describe your internship experience..."
            rows={4}
            className="w-full rounded-lg border border-slate-300 p-3"
          />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-bold text-slate-800">
            7. Resume Upload
          </h3>

          <input
            type="file"
            accept=".pdf"
            onChange={(event) =>
              setResume(event.target.files?.[0] ?? null)
            }
            className="block w-full text-sm text-slate-600"
          />

          {resume && (
            <p className="mt-3 text-sm text-green-700">
              Selected file: {resume.name}
            </p>
          )}
          {resumeFileName && (
            <button type="button" onClick={() => void downloadResume()} className="mt-3 block text-sm text-blue-700 hover:underline">
              Download current resume ({resumeFileName})
            </button>
          )}
        </section>

        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
        >
          Save Profile
        </button>
      </form>
    </div>
  )
}

export default StudentProfile
