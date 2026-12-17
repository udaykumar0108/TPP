

import { useCallback, useEffect, useMemo, useState } from 'react'
import { API_BASE_URL } from '../config/apiBase'

const API_URL = `${API_BASE_URL}/api`
const STUDENT_ID = 102
const PROVIDER_ID = 1

type Course = {
  id: number
  title: string
  provider: string
  duration: string
  category: string
  description: string
  skills: string
  mode: 'Online' | 'Offline' | 'Hybrid'
  schedule: string
  fee: number
  eligibility: string
  enrollmentDeadline: string
  published: boolean
}

type Enrollment = {
  id: number
  studentId: number
  courseId: number
  providerId: number
  progress: number
  status: string
  isCompleted: boolean
  attendance: number
  attendanceCount: number
  certificateIssued: boolean
  notes: string
}

type AttendanceRecord = {
  id: number
  attendance_date: string
  session_name: string
  attendance_status: 'Present' | 'Absent'
  notes?: string
}

type Certificate = {
  id: number
  enrollment_id: number
  student_id: number
  provider_id?: number
  training_program_id: number
  certificate_reference?: string
  certificate_url?: string
  issued_at?: string
}

const emptyCourse: Omit<Course, 'id'> = {
  title: '',
  provider: '',
  duration: '',
  category: 'Programming',
  description: '',
  skills: '',
  mode: 'Online',
  schedule: '',
  fee: 0,
  eligibility: '',
  enrollmentDeadline: '',
  published: false,
}

async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      data?.detail ||
      data?.message ||
      `Request failed with status ${response.status}`
    throw new Error(
      typeof message === 'string' ? message : JSON.stringify(message)
    )
  }

  return data as T
}

function asArray<T>(data: any): T[] {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.results)) return data.results
  return []
}

function mapCourse(item: any): Course {
  return {
    id: item.id,
    title: item.title ?? '',
    provider: item.provider ?? '',
    duration: item.duration ?? '',
    category: item.domain ?? '',
    description: item.description ?? '',
    skills: item.technologies ?? '',
    mode: item.mode ?? 'Online',
    schedule: item.schedule ?? '',
    fee: Number(item.fee ?? 0),
    eligibility: item.eligibility ?? '',
    enrollmentDeadline: item.enrollment_deadline ?? '',
    published: Boolean(item.is_published),
  }
}

function mapEnrollment(item: any, attendance: AttendanceRecord[]): Enrollment {
  const presentCount = attendance.filter(
    (record) => record.attendance_status === 'Present'
  ).length

  const attendanceCount = attendance.length

  return {
    id: item.id,
    studentId: item.student_id,
    courseId: item.training_program_id,
    providerId: item.provider_id,
    progress: Number(item.progress ?? 0),
    status: item.is_completed ? 'Completed' : item.status ?? 'Enrolled',
    isCompleted: Boolean(item.is_completed),
    attendance:
      attendanceCount === 0
        ? 0
        : Math.round((presentCount / attendanceCount) * 100),
    attendanceCount,
    certificateIssued: false,
    notes: item.notes ?? '',
  }
}

function TrainingManagement() {
  const [activeView, setActiveView] = useState('student')
  const [studentTab, setStudentTab] = useState('programs')
  const [tpoTab, setTpoTab] = useState('programs')

  const [studentCourses, setStudentCourses] = useState<Course[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [attendanceRecords, setAttendanceRecords] = useState<
    Record<number, AttendanceRecord[]>
  >({})

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [formData, setFormData] =
    useState<Omit<Course, 'id'>>(emptyCourse)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [selectedCertificate, setSelectedCertificate] =
    useState<Certificate | null>(null)

  const [progressDraft, setProgressDraft] = useState<Record<number, number>>(
    {}
  )
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [sessionName, setSessionName] = useState('General')
  const [attendanceStatus, setAttendanceStatus] = useState<
    'Present' | 'Absent'
  >('Present')
  const [attendanceNotes, setAttendanceNotes] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [publishedData, allProgramsData] = await Promise.all([
        apiRequest<any>('/training-programs/'),
        apiRequest<any>(
          `/training-programs/?include_unpublished=true&provider_id=${PROVIDER_ID}`
        ),
      ])

      const publishedPrograms = asArray<any>(publishedData).map(mapCourse)
      const providerPrograms = asArray<any>(allProgramsData).map(mapCourse)

      setStudentCourses(publishedPrograms)
      setCourses(providerPrograms)

      const enrollmentResults = await Promise.all(
        providerPrograms.map(async (program) => {
          try {
            const data = await apiRequest<any>(
              `/training-programs/${program.id}/enrollments?provider_id=${PROVIDER_ID}`
            )
            return asArray<any>(data)
          } catch {
            return []
          }
        })
      )

      const rawEnrollments = enrollmentResults.flat()

      const attendanceResults = await Promise.all(
        rawEnrollments.map(async (enrollment) => {
          try {
            const data = await apiRequest<any>(
              `/training-enrollments/${enrollment.id}/attendance?provider_id=${PROVIDER_ID}`
            )
            return {
              enrollmentId: enrollment.id,
              records: asArray<AttendanceRecord>(data),
            }
          } catch {
            return { enrollmentId: enrollment.id, records: [] }
          }
        })
      )

      const attendanceMap: Record<number, AttendanceRecord[]> = {}
      attendanceResults.forEach((item) => {
        attendanceMap[item.enrollmentId] = item.records
      })
      setAttendanceRecords(attendanceMap)

      const mappedEnrollments = rawEnrollments.map((item) =>
        mapEnrollment(item, attendanceMap[item.id] ?? [])
      )
      setEnrollments(mappedEnrollments)

      const [studentCertificateData, providerCertificateData] =
        await Promise.all([
          apiRequest<any>(`/certificates/?student_id=${STUDENT_ID}`),
          apiRequest<any>(`/certificates/?provider_id=${PROVIDER_ID}`),
        ])

      const studentCertificateList =
        asArray<Certificate>(studentCertificateData)
      const providerCertificateList =
        asArray<Certificate>(providerCertificateData)

      const allCertificates = [
        ...studentCertificateList,
        ...providerCertificateList,
      ]
      const uniqueCertificates = Array.from(
        new Map(allCertificates.map((item) => [item.id, item])).values()
      )

      setCertificates(uniqueCertificates)

      setEnrollments((previous) =>
        previous.map((enrollment) => ({
          ...enrollment,
          certificateIssued: uniqueCertificates.some(
            (certificate) => certificate.enrollment_id === enrollment.id
          ),
        }))
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load training data from the backend.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const studentEnrollments = useMemo(
    () => enrollments.filter((item) => item.studentId === STUDENT_ID),
    [enrollments]
  )

  const studentCertificates = useMemo(
    () => certificates.filter((item) => item.student_id === STUDENT_ID),
    [certificates]
  )

  const providerCertificates = useMemo(
    () => certificates.filter((item) => item.provider_id === PROVIDER_ID),
    [certificates]
  )

  const publishedCourses = studentCourses

  const filteredCourses = publishedCourses.filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.provider.toLowerCase().includes(search.toLowerCase())

    const matchesFilter =
      filter === 'All' || course.category === filter

    return matchesSearch && matchesFilter
  })

  const getCourse = (courseId: number) =>
    [...courses, ...studentCourses].find((course) => course.id === courseId)

  const getCertificate = (enrollmentId: number) =>
    certificates.find((item) => item.enrollment_id === enrollmentId)

  const showSuccess = (message: string) => {
    setSuccess(message)
    setError('')
  }

  const handleEnroll = async (course: Course) => {
    if (studentEnrollments.some((item) => item.courseId === course.id)) {
      setError('You are already enrolled in this program.')
      return
    }

    if (
      course.enrollmentDeadline &&
      new Date(`${course.enrollmentDeadline}T23:59:59`) < new Date()
    ) {
      setError('The enrollment deadline has passed.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await apiRequest(`/training-programs/${course.id}/enroll`, {
        method: 'POST',
        body: JSON.stringify({ student_id: STUDENT_ID }),
      })
      showSuccess('Enrollment successful!')
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enrollment failed.')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveCourse = async () => {
    if (
      !formData.title.trim() ||
      !formData.provider.trim() ||
      !formData.duration.trim() ||
      !formData.description.trim()
    ) {
      setError('Please fill in the required fields.')
      return
    }

    const payload = {
      title: formData.title,
      provider: formData.provider,
      description: formData.description,
      domain: formData.category,
      technologies: formData.skills,
      mode: formData.mode,
      duration: formData.duration,
      schedule: formData.schedule,
      fee: Number(formData.fee),
      eligibility: formData.eligibility,
      enrollment_deadline: formData.enrollmentDeadline || null,
      ...(editingId === null
        ? {
            provider_id: PROVIDER_ID,
            is_published: formData.published,
          }
        : {}),
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      if (editingId !== null) {
        await apiRequest(
          `/training-programs/${editingId}?provider_id=${PROVIDER_ID}`,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
          }
        )
        showSuccess('Training program updated successfully!')
      } else {
        await apiRequest('/training-programs/', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        showSuccess('Training program created successfully!')
      }

      setFormData(emptyCourse)
      setEditingId(null)
      setTpoTab('programs')
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save the program.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (course: Course) => {
    setFormData({
      title: course.title,
      provider: course.provider,
      duration: course.duration,
      category: course.category,
      description: course.description,
      skills: course.skills,
      mode: course.mode,
      schedule: course.schedule,
      fee: course.fee,
      eligibility: course.eligibility,
      enrollmentDeadline: course.enrollmentDeadline,
      published: course.published,
    })
    setEditingId(course.id)
    setTpoTab('create')
  }

  const togglePublish = async (course: Course) => {
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await apiRequest(
        `/training-programs/${course.id}?provider_id=${PROVIDER_ID}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ is_published: !course.published }),
        }
      )
      showSuccess(
        course.published
          ? 'Program unpublished successfully.'
          : 'Program published successfully.'
      )
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.')
    } finally {
      setSaving(false)
    }
  }

  const saveProgress = async (enrollment: Enrollment) => {
    const progress = progressDraft[enrollment.id] ?? enrollment.progress

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await apiRequest(
        `/training-enrollments/${enrollment.id}/progress?provider_id=${PROVIDER_ID}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            progress,
            notes: enrollment.notes || '',
          }),
        }
      )
      showSuccess('Student progress updated successfully.')
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update progress.')
    } finally {
      setSaving(false)
    }
  }

  const saveAttendance = async (enrollment: Enrollment) => {
    if (!attendanceDate || !sessionName.trim()) {
      setError('Enter the attendance date and session name.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await apiRequest(
        `/training-enrollments/${enrollment.id}/attendance?provider_id=${PROVIDER_ID}`,
        {
          method: 'POST',
          body: JSON.stringify({
            attendance_date: attendanceDate,
            session_name: sessionName.trim(),
            attendance_status: attendanceStatus,
            notes: attendanceNotes,
          }),
        }
      )
      showSuccess('Attendance recorded successfully.')
      setAttendanceNotes('')
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to record attendance.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleComplete = async (enrollment: Enrollment) => {
    if (
      !window.confirm(
        'Mark this student as completed and issue a certificate?'
      )
    ) {
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await apiRequest(
        `/training-enrollments/${enrollment.id}/complete?provider_id=${PROVIDER_ID}`,
        {
          method: 'POST',
          body: JSON.stringify({
            notes: enrollment.notes || 'Training completed successfully.',
            issue_certificate: true,
          }),
        }
      )
      showSuccess('Training completed and certificate issued.')
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete training.')
    } finally {
      setSaving(false)
    }
  }

  const downloadCertificate = (certificate: Certificate) => {
    if (certificate.certificate_url) {
      window.open(certificate.certificate_url, '_blank', 'noopener,noreferrer')
      return
    }

    const course = getCourse(certificate.training_program_id)
    const content = `TRAINING CERTIFICATE SUMMARY

Program: ${course?.title ?? 'Training Program'}
Certificate Reference: ${certificate.certificate_reference ?? 'Not provided'}
Student ID: ${certificate.student_id}
Issued: ${certificate.issued_at ?? 'Not specified'}

This is a text summary of the certificate record, not an official certificate document.`

    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Certificate-${certificate.id}-Summary.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  const inputClass =
    'w-full border border-slate-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 bg-white'

  const labelClass = 'block text-sm font-semibold text-slate-700 mb-2'
  const cardClass =
    'bg-white rounded-2xl border border-slate-200 shadow-sm p-6'

  const updateForm = (key: keyof Omit<Course, 'id'>, value: any) => {
    setFormData((previous) => ({ ...previous, [key]: value }))
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-gradient-to-r from-blue-950 to-blue-800 text-white px-6 py-8 md:px-10">
        <p className="text-blue-200 text-sm font-semibold uppercase tracking-wider">
          Training & Placement Portal
        </p>
        <h1 className="text-2xl md:text-3xl font-bold mt-2">
          Advanced Certification & Training Management
        </h1>
        <p className="text-blue-100 mt-2">
          Discover courses, develop skills and manage certification programs.
        </p>
      </header>

      <nav className="bg-white px-6 py-4 flex flex-wrap gap-3 border-b border-slate-200">
        {[
          ['student', '🎓 Student View'],
          ['tpo', '🏢 TPO View'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setActiveView(id)}
            className={`px-6 py-3 rounded-lg font-semibold ${
              activeView === id
                ? 'bg-blue-950 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      <main className="max-w-7xl mx-auto p-5 md:p-8">
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700">
            {success}
          </div>
        )}

        {loading ? (
          <div className={cardClass}>Loading training data from backend...</div>
        ) : (
          <>
            {activeView === 'student' && (
              <>
                <div className="mb-7">
                  <h2 className="text-2xl font-bold text-slate-800">
                    Welcome, Student #{STUDENT_ID}!
                  </h2>
                  <p className="text-slate-500 mt-1">
                    Explore training programs and manage your certifications.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
                  {[
                    ['Available Programs', publishedCourses.length, 'text-blue-950'],
                    ['My Enrollments', studentEnrollments.length, 'text-green-600'],
                    ['Certificates Earned', studentCertificates.length, 'text-orange-500'],
                  ].map(([label, value, color]) => (
                    <div className={cardClass} key={String(label)}>
                      <p className="text-slate-500">{label}</p>
                      <h2 className={`text-3xl font-bold mt-3 ${color}`}>
                        {value}
                      </h2>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 mb-7">
                  {[
                    ['programs', 'Training Programs'],
                    ['enrollments', 'My Enrollments'],
                    ['certificates', 'My Certificates'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setStudentTab(id)}
                      className={`px-5 py-3 rounded-lg font-semibold ${
                        studentTab === id
                          ? 'bg-blue-950 text-white'
                          : 'bg-white text-slate-700 border'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {studentTab === 'programs' && (
                  <>
                    <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
                      <div>
                        <h2 className="text-2xl font-bold text-slate-800">
                          Training Program List
                        </h2>
                        <p className="text-slate-500 mt-1">
                          Explore and enroll in certification programs.
                        </p>
                      </div>
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search programs or providers..."
                        className={`${inputClass} md:w-80`}
                      />
                    </div>

                    <div className="flex flex-wrap gap-3 mb-6">
                      {[
                        'All',
                        'Programming',
                        'AI & ML',
                        'Web Development',
                        'Cloud Computing',
                        'Data Science',
                        'Cyber Security',
                      ].map((item) => (
                        <button
                          key={item}
                          onClick={() => setFilter(item)}
                          className={`px-5 py-2 rounded-full font-medium ${
                            filter === item
                              ? 'bg-blue-950 text-white'
                              : 'bg-white border text-slate-700'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {filteredCourses.map((course) => {
                        const isEnrolled = studentEnrollments.some(
                          (item) => item.courseId === course.id
                        )

                        return (
                          <div key={course.id} className={cardClass}>
                            <span className="bg-blue-100 text-blue-800 text-xs px-3 py-1.5 rounded-full font-semibold">
                              {course.category}
                            </span>
                            <h3 className="text-xl font-bold text-slate-800 mt-5">
                              {course.title}
                            </h3>
                            <p className="text-blue-800 font-semibold mt-2">
                              🏢 {course.provider}
                            </p>
                            <p className="text-slate-600 mt-3">
                              {course.description}
                            </p>
                            <div className="mt-4 space-y-2 text-sm text-slate-600">
                              <p>⏱ Duration: {course.duration}</p>
                              <p>💻 Mode: {course.mode}</p>
                              <p>📅 Deadline: {course.enrollmentDeadline || 'Not specified'}</p>
                              <p>💰 Fee: {course.fee === 0 ? 'Free' : `₹${course.fee}`}</p>
                            </div>
                            <div className="flex flex-wrap gap-3 mt-5">
                              <button
                                onClick={() => setSelectedCourse(course)}
                                className="flex-1 border border-blue-950 text-blue-950 py-3 rounded-xl font-semibold"
                              >
                                View Details
                              </button>
                              <button
                                disabled={isEnrolled || saving}
                                onClick={() => handleEnroll(course)}
                                className={`flex-1 py-3 rounded-xl font-semibold text-white ${
                                  isEnrolled
                                    ? 'bg-green-600'
                                    : 'bg-blue-950 hover:bg-blue-800'
                                }`}
                              >
                                {isEnrolled ? '✓ Enrolled' : 'Enroll Now'}
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    {filteredCourses.length === 0 && (
                      <div className={cardClass}>No training programs found.</div>
                    )}
                  </>
                )}

                {studentTab === 'enrollments' && (
                  <>
                    <h2 className="text-2xl font-bold text-slate-800 mb-5">
                      My Training Enrollments
                    </h2>
                    {studentEnrollments.length === 0 ? (
                      <div className={cardClass}>
                        You have not enrolled in any programs yet.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {studentEnrollments.map((item) => {
                          const course = getCourse(item.courseId)
                          if (!course) return null
                          return (
                            <div key={item.id} className={cardClass}>
                              <div className="flex flex-col md:flex-row justify-between gap-4">
                                <div>
                                  <h3 className="text-lg font-bold text-slate-800">
                                    {course.title}
                                  </h3>
                                  <p className="text-blue-800 mt-1">
                                    {course.provider}
                                  </p>
                                  <p className="text-sm text-slate-500 mt-2">
                                    Duration: {course.duration}
                                  </p>
                                </div>
                                <span className="bg-green-100 text-green-700 px-4 py-2 rounded-lg h-fit font-semibold">
                                  {item.status}
                                </span>
                              </div>
                              <div className="mt-5">
                                <div className="flex justify-between text-sm mb-2">
                                  <span>Training Progress</span>
                                  <strong>{item.progress}%</strong>
                                </div>
                                <div className="bg-slate-200 rounded-full h-3">
                                  <div
                                    className="bg-blue-600 h-3 rounded-full"
                                    style={{ width: `${item.progress}%` }}
                                  />
                                </div>
                              </div>
                              <p className="text-sm text-slate-600 mt-4">
                                Attendance: {item.attendance}% ({item.attendanceCount} sessions recorded)
                              </p>
                              <button
                                onClick={() => setSelectedCourse(course)}
                                className="mt-4 border border-blue-950 text-blue-950 px-5 py-2 rounded-lg font-semibold"
                              >
                                View Training Details
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </>
                )}

                {studentTab === 'certificates' && (
                  <>
                    <h2 className="text-2xl font-bold text-slate-800 mb-5">
                      My Certificates
                    </h2>
                    {studentCertificates.length === 0 ? (
                      <div className={cardClass}>
                        No certificates available yet. Complete a training program to earn your certificate.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {studentCertificates.map((certificate) => {
                          const course = getCourse(certificate.training_program_id)
                          return (
                            <div key={certificate.id} className={cardClass}>
                              <p className="text-3xl">🏆</p>
                              <h3 className="font-bold text-lg mt-3">
                                {course?.title ?? 'Training Program'}
                              </h3>
                              <p className="text-slate-500 mt-2">
                                Reference: {certificate.certificate_reference || 'Not provided'}
                              </p>
                              <div className="flex gap-3 mt-5">
                                <button
                                  onClick={() => setSelectedCertificate(certificate)}
                                  className="flex-1 bg-blue-950 text-white py-3 rounded-lg font-semibold"
                                >
                                  Certificate Details
                                </button>
                                <button
                                  onClick={() => downloadCertificate(certificate)}
                                  className="flex-1 border border-blue-950 text-blue-950 py-3 rounded-lg font-semibold"
                                >
                                  Open / Download
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {activeView === 'tpo' && (
              <>
                <div className="mb-7">
                  <h2 className="text-2xl font-bold text-slate-800">
                    TPO Training Management
                  </h2>
                  <p className="text-slate-500 mt-1">
                    Create programs, manage enrollments and monitor student progress.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
                  {[
                    ['Total Programs', courses.length, 'text-blue-950'],
                    ['Total Enrollments', enrollments.length, 'text-green-600'],
                    ['Completed Programs', enrollments.filter((item) => item.isCompleted).length, 'text-orange-500'],
                  ].map(([label, value, color]) => (
                    <div className={cardClass} key={String(label)}>
                      <p className="text-slate-500">{label}</p>
                      <h2 className={`text-3xl font-bold mt-3 ${color}`}>
                        {value}
                      </h2>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 mb-7">
                  {[
                    ['programs', 'Manage Programs'],
                    ['create', editingId ? 'Edit Training' : 'Create Training'],
                    ['enrollments', 'Enrollment Management'],
                    ['attendance', 'Attendance / Progress'],
                    ['certificates', 'Certificate List'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setTpoTab(id)}
                      className={`px-5 py-3 rounded-lg font-semibold ${
                        tpoTab === id
                          ? 'bg-blue-950 text-white'
                          : 'bg-white border text-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {tpoTab === 'programs' && (
                  <>
                    <div className="flex justify-between items-center mb-5">
                      <h2 className="text-xl font-bold text-slate-800">
                        Manage Training Programs
                      </h2>
                      <button
                        onClick={() => {
                          setFormData(emptyCourse)
                          setEditingId(null)
                          setTpoTab('create')
                        }}
                        className="bg-blue-950 text-white px-5 py-3 rounded-xl font-semibold"
                      >
                        + Create Program
                      </button>
                    </div>
                    <div className="space-y-4">
                      {courses.map((course) => (
                        <div key={course.id} className={cardClass}>
                          <div className="flex flex-col md:flex-row justify-between gap-5">
                            <div>
                              <h3 className="font-bold text-lg text-slate-800">
                                {course.title}
                              </h3>
                              <p className="text-blue-800 mt-1">
                                {course.provider}
                              </p>
                              <p className="text-sm text-slate-500 mt-2">
                                {course.category} | {course.duration} | {course.mode}
                              </p>
                              <span className={`inline-block mt-3 px-3 py-1 rounded-full text-sm font-semibold ${
                                course.published
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-orange-100 text-orange-700'
                              }`}>
                                {course.published ? 'Published' : 'Draft'}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2 items-center">
                              <button
                                onClick={() => handleEdit(course)}
                                className="border border-blue-950 text-blue-950 px-4 py-2 rounded-lg font-semibold"
                              >
                                Edit
                              </button>
                              <button
                                disabled={saving}
                                onClick={() => togglePublish(course)}
                                className="bg-green-600 text-white px-4 py-2 rounded-lg font-semibold"
                              >
                                {course.published ? 'Unpublish' : 'Publish'}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                      {courses.length === 0 && (
                        <div className={cardClass}>No programs created yet.</div>
                      )}
                    </div>
                  </>
                )}

                {tpoTab === 'create' && (
                  <div className={cardClass}>
                    <h2 className="text-xl font-bold text-slate-800 mb-6">
                      {editingId ? 'Edit Training Program' : 'Create New Training Program'}
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {([
                        ['title', 'Program Title'],
                        ['provider', 'Provider'],
                        ['duration', 'Duration'],
                        ['skills', 'Skills / Technologies'],
                        ['schedule', 'Schedule'],
                        ['eligibility', 'Eligibility'],
                      ] as const).map(([key, label]) => (
                        <div key={key}>
                          <label className={labelClass}>{label}</label>
                          <input
                            value={formData[key]}
                            onChange={(e) => updateForm(key, e.target.value)}
                            className={inputClass}
                            placeholder={`Enter ${label.toLowerCase()}`}
                          />
                        </div>
                      ))}

                      <div>
                        <label className={labelClass}>Domain</label>
                        <select
                          value={formData.category}
                          onChange={(e) => updateForm('category', e.target.value)}
                          className={inputClass}
                        >
                          <option>Programming</option>
                          <option>AI & ML</option>
                          <option>Web Development</option>
                          <option>Cloud Computing</option>
                          <option>Data Science</option>
                          <option>Cyber Security</option>
                          <option>Other</option>
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>Mode</label>
                        <select
                          value={formData.mode}
                          onChange={(e) => updateForm('mode', e.target.value)}
                          className={inputClass}
                        >
                          <option>Online</option>
                          <option>Offline</option>
                          <option>Hybrid</option>
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>Enrollment Deadline</label>
                        <input
                          type="date"
                          value={formData.enrollmentDeadline}
                          onChange={(e) => updateForm('enrollmentDeadline', e.target.value)}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Fee (₹)</label>
                        <input
                          type="number"
                          min="0"
                          value={formData.fee}
                          onChange={(e) =>
                            updateForm('fee', Math.max(0, Number(e.target.value)))
                          }
                          className={inputClass}
                        />
                        <p className="text-xs text-slate-500 mt-1">
                          Display only. No payment collection.
                        </p>
                      </div>

                      <div className="md:col-span-2">
                        <label className={labelClass}>Description</label>
                        <textarea
                          rows={4}
                          value={formData.description}
                          onChange={(e) => updateForm('description', e.target.value)}
                          className={inputClass}
                          placeholder="Enter program description"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={formData.published}
                            onChange={(e) => updateForm('published', e.target.checked)}
                          />
                          Publish immediately after creation
                        </label>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-4">
                      Start date, end date and certification details are not currently stored by the Module 18 backend, so they are not included in this form.
                    </p>

                    <div className="flex flex-wrap gap-3 mt-7">
                      <button
                        disabled={saving}
                        onClick={handleSaveCourse}
                        className="bg-blue-950 hover:bg-blue-800 text-white px-7 py-3 rounded-xl font-semibold disabled:opacity-50"
                      >
                        {saving
                          ? 'Saving...'
                          : editingId
                            ? 'Save Changes'
                            : 'Create Program'}
                      </button>
                      <button
                        onClick={() => {
                          setFormData(emptyCourse)
                          setEditingId(null)
                          setTpoTab('programs')
                        }}
                        className="bg-slate-200 text-slate-700 px-7 py-3 rounded-xl font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {tpoTab === 'enrollments' && (
                  <>
                    <h2 className="text-xl font-bold text-slate-800 mb-5">
                      Student Enrollment Management
                    </h2>
                    {enrollments.length === 0 ? (
                      <div className={cardClass}>No students have enrolled yet.</div>
                    ) : (
                      <div className="overflow-x-auto bg-white rounded-2xl border">
                        <table className="w-full text-left">
                          <thead className="bg-blue-950 text-white">
                            <tr>
                              <th className="p-4">Student ID</th>
                              <th className="p-4">Program</th>
                              <th className="p-4">Progress</th>
                              <th className="p-4">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {enrollments.map((item) => (
                              <tr key={item.id} className="border-t">
                                <td className="p-4">{item.studentId}</td>
                                <td className="p-4">
                                  {getCourse(item.courseId)?.title || 'Program unavailable'}
                                </td>
                                <td className="p-4">{item.progress}%</td>
                                <td className="p-4">
                                  <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm">
                                    {item.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}

                {tpoTab === 'attendance' && (
                  <>
                    <h2 className="text-xl font-bold text-slate-800 mb-5">
                      Attendance and Progress Management
                    </h2>

                    {enrollments.length === 0 ? (
                      <div className={cardClass}>
                        No enrolled students available. Students must enroll first.
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {enrollments.map((item) => (
                          <div key={item.id} className={cardClass}>
                            <h3 className="font-bold text-lg text-slate-800">
                              Student #{item.studentId}
                            </h3>
                            <p className="text-blue-800 mt-1">
                              {getCourse(item.courseId)?.title || 'Program unavailable'}
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
                              <div>
                                <label className={labelClass}>Attendance Percentage</label>
                                <div className="rounded-xl bg-slate-100 p-3 font-semibold">
                                  {item.attendance}% ({item.attendanceCount} sessions recorded)
                                </div>
                              </div>
                              <div>
                                <label className={labelClass}>Training Progress (%)</label>
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={progressDraft[item.id] ?? item.progress}
                                  disabled={item.isCompleted}
                                  onChange={(e) =>
                                    setProgressDraft((previous) => ({
                                      ...previous,
                                      [item.id]: Math.min(100, Math.max(0, Number(e.target.value))),
                                    }))
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>

                            {!item.isCompleted && (
                              <>
                                <button
                                  disabled={saving}
                                  onClick={() => saveProgress(item)}
                                  className="mt-4 bg-blue-950 text-white px-5 py-2 rounded-lg font-semibold"
                                >
                                  Save Progress
                                </button>

                                <div className="border-t mt-6 pt-5">
                                  <h4 className="font-bold text-slate-800 mb-4">
                                    Record Attendance Session
                                  </h4>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <label className={labelClass}>Attendance Date</label>
                                      <input
                                        type="date"
                                        value={attendanceDate}
                                        onChange={(e) => setAttendanceDate(e.target.value)}
                                        className={inputClass}
                                      />
                                    </div>
                                    <div>
                                      <label className={labelClass}>Session Name</label>
                                      <input
                                        value={sessionName}
                                        onChange={(e) => setSessionName(e.target.value)}
                                        className={inputClass}
                                        placeholder="Example: Python Basics"
                                      />
                                    </div>
                                    <div>
                                      <label className={labelClass}>Attendance Status</label>
                                      <select
                                        value={attendanceStatus}
                                        onChange={(e) =>
                                          setAttendanceStatus(e.target.value as 'Present' | 'Absent')
                                        }
                                        className={inputClass}
                                      >
                                        <option>Present</option>
                                        <option>Absent</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className={labelClass}>Notes</label>
                                      <input
                                        value={attendanceNotes}
                                        onChange={(e) => setAttendanceNotes(e.target.value)}
                                        className={inputClass}
                                        placeholder="Optional notes"
                                      />
                                    </div>
                                  </div>
                                  <button
                                    disabled={saving}
                                    onClick={() => saveAttendance(item)}
                                    className="mt-4 bg-indigo-700 text-white px-5 py-3 rounded-xl font-semibold"
                                  >
                                    Save Attendance
                                  </button>
                                </div>

                                <button
                                  disabled={saving}
                                  onClick={() => handleComplete(item)}
                                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-semibold mt-5"
                                >
                                  Mark Completed & Issue Certificate
                                </button>
                              </>
                            )}

                            {item.isCompleted && (
                              <span className="inline-block bg-green-100 text-green-700 px-4 py-2 rounded-lg mt-4 font-semibold">
                                ✓ Completed
                              </span>
                            )}

                            {attendanceRecords[item.id]?.length > 0 && (
                              <div className="mt-5">
                                <h4 className="font-semibold text-slate-700 mb-2">
                                  Recorded Sessions
                                </h4>
                                <div className="space-y-2">
                                  {attendanceRecords[item.id].map((record) => (
                                    <div
                                      key={record.id}
                                      className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 p-3 text-sm"
                                    >
                                      <span>
                                        {record.attendance_date} — {record.session_name}
                                      </span>
                                      <strong
                                        className={
                                          record.attendance_status === 'Present'
                                            ? 'text-green-700'
                                            : 'text-red-600'
                                        }
                                      >
                                        {record.attendance_status}
                                      </strong>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {tpoTab === 'certificates' && (
                  <>
                    <h2 className="text-xl font-bold text-slate-800 mb-5">
                      Certificate List
                    </h2>
                    {providerCertificates.length === 0 ? (
                      <div className={cardClass}>
                        No certificates have been issued yet.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {providerCertificates.map((certificate) => (
                          <div
                            key={certificate.id}
                            className={`${cardClass} flex flex-col md:flex-row justify-between gap-4`}
                          >
                            <div>
                              <h3 className="font-bold text-lg">
                                Student #{certificate.student_id}
                              </h3>
                              <p className="text-blue-800 mt-1">
                                {getCourse(certificate.training_program_id)?.title}
                              </p>
                              <p className="text-sm text-green-700 mt-2">
                                Certificate Issued
                              </p>
                            </div>
                            <button
                              onClick={() => setSelectedCertificate(certificate)}
                              className="bg-blue-950 text-white px-5 py-3 rounded-lg font-semibold"
                            >
                              View Certificate Details
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Connected to Module 18 backend · Demo Student ID: {STUDENT_ID} · Demo Provider ID: {PROVIDER_ID}
          </p>
          <button
            onClick={loadData}
            disabled={loading || saving}
            className="border border-slate-300 bg-white px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 disabled:opacity-50"
          >
            Refresh Data
          </button>
        </div>
      </main>

      {selectedCourse && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start gap-4">
              <h2 className="text-2xl font-bold text-slate-800">
                Training Details
              </h2>
              <button
                onClick={() => setSelectedCourse(null)}
                className="text-2xl text-slate-500"
              >
                ×
              </button>
            </div>
            <h3 className="text-xl font-bold text-blue-950 mt-5">
              {selectedCourse.title}
            </h3>
            <p className="text-slate-600 mt-2">
              {selectedCourse.description}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 text-sm">
              {[
                ['Provider', selectedCourse.provider],
                ['Domain', selectedCourse.category],
                ['Skills / Technologies', selectedCourse.skills],
                ['Mode', selectedCourse.mode],
                ['Duration', selectedCourse.duration],
                ['Schedule', selectedCourse.schedule],
                ['Fee', selectedCourse.fee === 0 ? 'Free' : `₹${selectedCourse.fee}`],
                ['Eligibility', selectedCourse.eligibility],
                ['Enrollment Deadline', selectedCourse.enrollmentDeadline],
              ].map(([label, value]) => (
                <div key={label} className="bg-slate-50 rounded-lg p-3">
                  <p className="text-slate-500 font-medium">{label}</p>
                  <p className="text-slate-800 mt-1">{value || 'Not specified'}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => setSelectedCourse(null)}
              className="w-full bg-blue-950 text-white py-3 rounded-xl font-semibold mt-6"
            >
              Close Details
            </button>
          </div>
        </div>
      )}

      {selectedCertificate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 md:p-8 max-w-xl w-full">
            <div className="text-center border-4 border-double border-blue-900 p-7">
              <p className="text-4xl">🏆</p>
              <h2 className="text-2xl font-bold text-blue-950 mt-4">
                Certificate of Completion
              </h2>
              <p className="text-slate-500 mt-5">
                Certificate issued for Student
              </p>
              <h3 className="text-2xl font-bold text-slate-800 mt-3">
                #{selectedCertificate.student_id}
              </h3>
              <p className="text-slate-600 mt-5">
                {getCourse(selectedCertificate.training_program_id)?.title ?? 'Training Program'}
              </p>
              <p className="text-slate-600 mt-4">
                Reference: {selectedCertificate.certificate_reference || 'Not provided'}
              </p>
              <p className="text-slate-600 mt-2">
                Issued: {selectedCertificate.issued_at || 'Not specified'}
              </p>
              <p className="text-green-700 font-semibold mt-5">
                Successfully Completed
              </p>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => downloadCertificate(selectedCertificate)}
                className="flex-1 bg-blue-950 text-white py-3 rounded-xl font-semibold"
              >
                Open / Download
              </button>
              <button
                onClick={() => setSelectedCertificate(null)}
                className="flex-1 bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default TrainingManagement
