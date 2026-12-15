
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  GraduationCap,
  UserRound,
  Building2,
  ArrowLeft,
  MailCheck,
  Upload,
  Eye,
  EyeOff,
} from 'lucide-react'

import {
  registerTPO,
  registerHR,
  registerStudent,
  getColleges,
} from '../../services/authService'

const initialForm = {
  full_name: '',
  email: '',
  phone: '',
  password: '',
  confirm_password: '',

  // TPO fields
  college_name: '',
  college_code: '',
  college_type: '',
  website: '',
  university_name: '',
  address: '',
  city: '',
  state: '',
  designation: '',
  departments: '',
  graduation_years: '',
  placement_office_email: '',
  placement_office_phone: '',

  // HR fields
  company_name: '',
  industry: '',
  company_size: '',
  headquarters: '',
  country: '',
  recruitment_email: '',

  // Student fields
  college_id: '',
  roll_number: '',
  degree: '',
  branch: '',
  graduation_year: '',
}

const inputClass =
  'w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

const labelClass =
  'block text-sm font-semibold text-slate-700 mb-2'

function Register() {
  const [role, setRole] = useState('STUDENT')
  const [form, setForm] = useState(initialForm)

  const [document, setDocument] = useState(null)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [consent, setConsent] = useState(false)

  const [colleges, setColleges] = useState([])
  const [collegeLoading, setCollegeLoading] = useState(false)
  const [collegeError, setCollegeError] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [loading, setLoading] = useState(false)

  // Load approved colleges for student registration.
  useEffect(() => {
    if (role !== 'STUDENT') return

    let cancelled = false

    const loadColleges = async () => {
      setCollegeLoading(true)
      setCollegeError('')

      try {
        const data = await getColleges()

        if (!cancelled) {
          setColleges(Array.isArray(data) ? data : [])
        }
      } catch (err) {
        if (!cancelled) {
          const detail = err.response?.data?.detail

          setCollegeError(
            typeof detail === 'string'
              ? detail
              : 'Unable to load approved colleges.'
          )
        }
      } finally {
        if (!cancelled) {
          setCollegeLoading(false)
        }
      }
    }

    loadColleges()

    return () => {
      cancelled = true
    }
  }, [role])

  // Common input handler.
  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError('')
  }

  // Change registration role.
  const handleRoleChange = (newRole) => {
    setRole(newRole)
    setForm(initialForm)
    setDocument(null)
    setConsent(false)
    setError('')
    setSuccess('')
    setRegisteredEmail('')
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  // Verification document validation.
  const handleDocumentChange = (event) => {
    const file = event.target.files?.[0]

    setError('')
    setDocument(null)

    if (!file) return

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ]

    if (!allowedTypes.includes(file.type)) {
      setError('Upload only PDF, JPG or PNG documents.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Document size must not exceed 5 MB.')
      event.target.value = ''
      return
    }

    setDocument(file)
  }

  // Custom form validation.
  const validateForm = () => {
    if (form.password !== form.confirm_password) {
      return 'Password and confirm password do not match.'
    }

    if (
      form.password.length < 8 ||
      !/[A-Z]/.test(form.password) ||
      !/[a-z]/.test(form.password) ||
      !/[0-9]/.test(form.password) ||
      !/[^A-Za-z0-9]/.test(form.password)
    ) {
      return 'Password must contain at least 8 characters, uppercase, lowercase, number and special character.'
    }

    if (!consent) {
      return 'Please accept the terms and conditions.'
    }

    if (role === 'TPO' || role === 'HR') {
      if (!document) {
        return 'Please upload your organization verification document.'
      }
    }

    if (role === 'TPO') {
      const departments = form.departments
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)

      const years = form.graduation_years
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)

      if (departments.length === 0) {
        return 'Enter at least one department.'
      }

      if (years.length === 0) {
        return 'Enter at least one graduation year.'
      }

      if (years.some((year) => !/^\d{4}$/.test(year))) {
        return 'Enter valid graduation years, separated by commas.'
      }
    }

    if (role === 'STUDENT') {
      if (!form.college_id) {
        return 'Please select your college.'
      }

      if (
        !/^\d{4}$/.test(form.graduation_year.trim())
      ) {
        return 'Enter a valid four-digit graduation year.'
      }
    }

    return ''
  }

  // Submit registration.
  const handleSubmit = async (event) => {
    event.preventDefault()

    if (loading || success) return

    setError('')
    setSuccess('')
    setRegisteredEmail('')

    const validationError = validateForm()

    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)

    try {
      const commonData = {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        password: form.password,
      }

      if (role === 'TPO') {
        await registerTPO({
          ...commonData,

          college_name: form.college_name.trim(),
          college_code: form.college_code.trim() || null,
          college_type: form.college_type.trim(),

          website: form.website.trim(),
          university_name: form.university_name.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),

          designation: form.designation.trim(),

          departments: form.departments
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),

          graduation_years: form.graduation_years
            .split(',')
            .map((item) => Number(item.trim()))
            .filter(Boolean),

          placement_office_email:
            form.placement_office_email.trim(),

          placement_office_phone:
            form.placement_office_phone.trim(),

          verification_document: document,
        })
      } else if (role === 'HR') {
        await registerHR({
          ...commonData,

          company_name: form.company_name.trim(),
          website: form.website.trim(),
          industry: form.industry.trim(),

          company_size: form.company_size.trim() || null,

          headquarters: form.headquarters.trim(),
          country: form.country.trim(),
          designation: form.designation.trim(),

          recruitment_email: form.recruitment_email.trim(),

          verification_document: document,
        })
      } else {
        await registerStudent({
          ...commonData,

          college_id: Number(form.college_id),

          roll_number: form.roll_number.trim() || null,

          degree: form.degree.trim(),
          branch: form.branch.trim(),

          graduation_year: Number(form.graduation_year),
        })
      }

      setRegisteredEmail(commonData.email)

      if (role === 'TPO') {
        setSuccess(
          'Your TPO registration was successful. Verify your email first. Your college registration will then be reviewed by the Platform Admin.'
        )
      } else if (role === 'HR') {
        setSuccess(
          'Your HR registration was successful. Verify your email first. Your company registration will then be reviewed by the Platform Admin.'
        )
      } else {
        setSuccess(
          'Your student registration was successful. Please verify your email and follow the account activation process.'
        )
      }

      // Clear form after successful registration.
      setForm(initialForm)
      setDocument(null)
      setConsent(false)
    } catch (err) {
      const detail = err.response?.data?.detail

      if (Array.isArray(detail)) {
        setError(
          detail.map((item) => item.msg).join(', ')
        )
      } else {
        setError(
          typeof detail === 'string'
            ? detail
            : 'Registration failed. Please try again.'
        )
      }
    } finally {
      setLoading(false)
    }
  }

  // Reusable text input.
  const renderInput = (
    name,
    label,
    placeholder,
    options = {}
  ) => (
    <div>
      <label className={labelClass}>
        {label}
      </label>

      <input
        name={name}
        value={form[name]}
        onChange={handleChange}
        placeholder={placeholder}
        className={inputClass}
        required={options.required !== false}
        type={options.type || 'text'}
        minLength={options.minLength}
        maxLength={options.maxLength}
        min={options.min}
        max={options.max}
      />
    </div>
  )

  // Reusable password input.
  const renderPassword = (
    name,
    label,
    visible,
    toggle
  ) => (
    <div>
      <label className={labelClass}>
        {label}
      </label>

      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          name={name}
          value={form[name]}
          onChange={handleChange}
          placeholder="Enter password"
          className={`${inputClass} pr-12`}
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          required
        />

        <button
          type="button"
          onClick={toggle}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  )

  // Organization document upload.
  const renderDocumentUpload = () => (
    <div>
      <label className={labelClass}>
        Organization Verification Document
      </label>

      <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-6 cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition">
        <Upload size={28} className="text-blue-600" />

        <span className="text-sm font-semibold text-slate-700">
          {document
            ? document.name
            : 'Choose verification document'}
        </span>

        <span className="text-xs text-slate-500">
          PDF, JPG or PNG · Maximum 5 MB
        </span>

        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleDocumentChange}
          className="hidden"
        />
      </label>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">

      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-xl p-6 sm:p-10">

        {!success && (
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-600 mb-7"
          >
            <ArrowLeft size={18} />
            Back to Login
          </Link>
        )}

        <div className="flex items-center gap-3 mb-7">
          <div className="bg-blue-600 text-white p-3 rounded-xl">
            <GraduationCap size={28} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Create Your Account
            </h1>

            <p className="text-sm text-slate-500">
              Join the Training & Placement Platform
            </p>
          </div>
        </div>

        {/* Registration success */}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-5 mb-6 text-sm">

            <div className="flex items-center gap-2 mb-3">
              <MailCheck size={23} />

              <h3 className="font-bold text-base">
                Registration Successful!
              </h3>
            </div>

            <p>{success}</p>

            <p className="mt-3">
              Registered email: <strong>{registeredEmail}</strong>
            </p>

            <p className="mt-3">
              If email delivery is configured, check your inbox and spam
              folder for the verification link.
            </p>

            <Link
              to="/verify-email"
              className="inline-flex items-center justify-center mt-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-lg"
            >
              Verify Email / Resend Verification
            </Link>

            <div className="mt-4">
              <Link
                to="/"
                className="text-blue-700 font-semibold hover:underline"
              >
                Back to Login
              </Link>
            </div>

          </div>
        )}

        {/* Registration error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {/* Registration form */}
        {!success && (
          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            {/* Role selection */}
            <div>
              <label className={labelClass}>
                Select Account Type
              </label>

              <div className="grid grid-cols-3 gap-3">
                {[
                  {
                    value: 'STUDENT',
                    label: 'Student',
                    icon: <UserRound size={23} />,
                  },
                  {
                    value: 'TPO',
                    label: 'TPO',
                    icon: <GraduationCap size={23} />,
                  },
                  {
                    value: 'HR',
                    label: 'HR',
                    icon: <Building2 size={23} />,
                  },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleRoleChange(item.value)}
                    className={`border rounded-xl p-3 flex flex-col items-center gap-2 ${
                      role === item.value
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {item.icon}

                    <span className="text-sm font-semibold">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Common fields */}
            <div className="border-t pt-5">
              <h2 className="text-lg font-bold text-slate-900">
                Personal Information
              </h2>
            </div>

            {renderInput(
              'full_name',
              'Full Name',
              'Enter your full name',
              { minLength: 2, maxLength: 150 }
            )}

            {renderInput(
              'email',
              'Email Address',
              'Enter your email address',
              { type: 'email' }
            )}

            {renderInput(
              'phone',
              'Phone Number',
              'Enter your phone number',
              {
                type: 'tel',
                maxLength: 20,
                required: role !== 'STUDENT',
              }
            )}

            {renderPassword(
              'password',
              'Password',
              showPassword,
              () => setShowPassword((value) => !value)
            )}

            <p className="text-xs text-slate-500 -mt-3">
              Use at least 8 characters with uppercase, lowercase,
              number and special character.
            </p>

            {renderPassword(
              'confirm_password',
              'Confirm Password',
              showConfirmPassword,
              () => setShowConfirmPassword((value) => !value)
            )}

            {/* TPO fields */}
            {role === 'TPO' && (
              <>
                <div className="border-t pt-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    College Information
                  </h2>

                  <p className="text-sm text-slate-500 mt-1">
                    Register your college for Platform Admin verification.
                  </p>
                </div>

                {renderInput(
                  'college_name',
                  'College Name',
                  'Enter college name'
                )}

                {renderInput(
                  'college_type',
                  'College Type',
                  'Example: Engineering / University'
                )}

                {renderInput(
                  'college_code',
                  'College Code (Optional)',
                  'Example: ABC001',
                  { required: false }
                )}

                {renderInput(
                  'website',
                  'College Website',
                  'https://example.com',
                  { type: 'url' }
                )}

                {renderInput(
                  'university_name',
                  'University Affiliation',
                  'Enter university name'
                )}

                <div>
                  <label className={labelClass}>
                    College Address
                  </label>

                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Enter complete college address"
                    className={inputClass}
                    rows={3}
                    required
                  />
                </div>

                {renderInput('state', 'State', 'Enter state')}

                {renderInput('city', 'City', 'Enter city')}

                {renderInput(
                  'designation',
                  'Designation',
                  'Example: Training & Placement Officer'
                )}

                {renderInput(
                  'departments',
                  'Departments',
                  'Example: CSE, ECE, EEE'
                )}

                <p className="text-xs text-slate-500 -mt-3">
                  Enter departments separated by commas.
                </p>

                {renderInput(
                  'graduation_years',
                  'Graduation Years',
                  'Example: 2026, 2027, 2028'
                )}

                <p className="text-xs text-slate-500 -mt-3">
                  Enter applicable graduation years separated by commas.
                </p>

                {renderInput(
                  'placement_office_email',
                  'Placement Office Email',
                  'placement@example.edu',
                  { type: 'email' }
                )}

                {renderInput(
                  'placement_office_phone',
                  'Placement Office Phone',
                  'Enter placement office phone',
                  { type: 'tel' }
                )}

                {renderDocumentUpload()}
              </>
            )}

            {/* HR fields */}
            {role === 'HR' && (
              <>
                <div className="border-t pt-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    Company Information
                  </h2>

                  <p className="text-sm text-slate-500 mt-1">
                    Register your company for verification.
                  </p>
                </div>

                {renderInput(
                  'company_name',
                  'Company Name',
                  'Enter company name'
                )}

                {renderInput(
                  'website',
                  'Company Website',
                  'https://example.com',
                  { type: 'url' }
                )}

                {renderInput(
                  'industry',
                  'Industry',
                  'Example: Information Technology'
                )}

                {renderInput(
                  'company_size',
                  'Company Size (Optional)',
                  'Example: 50-100',
                  { required: false }
                )}

                {renderInput(
                  'headquarters',
                  'Headquarters',
                  'Enter headquarters city'
                )}

                {renderInput(
                  'country',
                  'Country',
                  'Enter country'
                )}

                {renderInput(
                  'designation',
                  'HR Designation',
                  'Example: HR Manager'
                )}

                {renderInput(
                  'recruitment_email',
                  'Recruitment Email',
                  'careers@example.com',
                  { type: 'email' }
                )}

                {renderDocumentUpload()}
              </>
            )}

            {/* Student fields */}
            {role === 'STUDENT' && (
              <>
                <div className="border-t pt-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    Student Information
                  </h2>
                </div>

                <div>
                  <label className={labelClass}>
                    College
                  </label>

                  <select
                    name="college_id"
                    value={form.college_id}
                    onChange={handleChange}
                    className={inputClass}
                    required
                    disabled={
                      collegeLoading ||
                      colleges.length === 0
                    }
                  >
                    <option value="">
                      {collegeLoading
                        ? 'Loading approved colleges...'
                        : 'Select your college'}
                    </option>

                    {colleges.map((college) => (
                      <option
                        key={college.id}
                        value={college.id}
                      >
                        {college.college_name}

                        {college.college_code
                          ? ` (${college.college_code})`
                          : ''}
                      </option>
                    ))}
                  </select>

                  {collegeError && (
                    <p className="text-sm text-red-600 mt-2">
                      {collegeError}
                    </p>
                  )}

                  {!collegeLoading &&
                    !collegeError &&
                    colleges.length === 0 && (
                      <p className="text-sm text-amber-600 mt-2">
                        No approved colleges are currently available.
                      </p>
                    )}
                </div>

                {renderInput(
                  'roll_number',
                  'Student ID / Roll Number (Optional)',
                  'Enter your student ID',
                  { required: false }
                )}

                {renderInput(
                  'degree',
                  'Degree',
                  'Example: B.Tech'
                )}

                {renderInput(
                  'branch',
                  'Branch',
                  'Example: Computer Science and Engineering'
                )}

                {renderInput(
                  'graduation_year',
                  'Graduation Year',
                  'Example: 2027',
                  {
                    type: 'number',
                    min: 2000,
                    max: 2100,
                  }
                )}
              </>
            )}

            {/* Consent */}
            <div className="border-t pt-5">
              <label className="flex items-start gap-3 text-sm text-slate-600">

                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) =>
                    setConsent(event.target.checked)
                  }
                  className="mt-1 h-4 w-4 accent-blue-600"
                />

                <span>
                  I confirm that the information provided is accurate and
                  agree to the platform terms and conditions.
                </span>

              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={
                loading ||
                (role === 'STUDENT' &&
                  (collegeLoading ||
                    collegeError ||
                    colleges.length === 0))
              }
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-xl py-3.5 transition"
            >
              {loading
                ? 'Creating Account...'
                : 'Create Account'}
            </button>

          </form>
        )}

        {!success && (
          <p className="text-center text-sm text-slate-500 mt-7">
            Already have an account?{' '}

            <Link
              to="/"
              className="text-blue-600 font-semibold hover:underline"
            >
              Sign In
            </Link>
          </p>
        )}

      </div>
    </div>
  )
}

export default Register
