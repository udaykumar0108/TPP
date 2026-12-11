
import { useState } from 'react'

type Course = {
  id: number
  title: string
  provider: string
  duration: string
  category: string
  description: string
  skills: string
  mode: string
  schedule: string
  startDate: string
  endDate: string
  fee: number
  eligibility: string
  enrollmentDeadline: string
  certificationDetails: string
  published: boolean
}

type Enrollment = {
  id: number
  courseId: number
  studentName: string
  studentEmail: string
  attendance: number
  progress: number
  status: 'Enrolled' | 'Completed'
  certificateIssued: boolean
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
  startDate: '',
  endDate: '',
  fee: 0,
  eligibility: '',
  enrollmentDeadline: '',
  certificationDetails: '',
  published: false,
}

function TrainingManagement() {
  const [activeView, setActiveView] = useState('student')
  const [studentTab, setStudentTab] = useState('programs')
  const [tpoTab, setTpoTab] = useState('programs')

  const [courses, setCourses] = useState<Course[]>([
    {
      id: 1,
      title: 'Python Programming Certification',
      provider: 'Coursera',
      duration: '8 Weeks',
      category: 'Programming',
      description: 'Learn Python programming from basics to advanced concepts.',
      skills: 'Python, Programming, Problem Solving',
      mode: 'Online',
      schedule: 'Monday to Friday, 6 PM',
      startDate: '2027-01-05',
      endDate: '2027-03-02',
      fee: 0,
      eligibility: 'Basic computer knowledge',
      enrollmentDeadline: '2026-12-30',
      certificationDetails: 'Certificate after successful completion.',
      published: true,
    },
    {
      id: 2,
      title: 'Artificial Intelligence Certification',
      provider: 'Google',
      duration: '10 Weeks',
      category: 'AI & ML',
      description: 'Learn artificial intelligence and machine learning fundamentals.',
      skills: 'Python, AI, Machine Learning',
      mode: 'Online',
      schedule: 'Saturday and Sunday, 10 AM',
      startDate: '2027-01-10',
      endDate: '2027-03-20',
      fee: 0,
      eligibility: 'Basic programming knowledge',
      enrollmentDeadline: '2027-01-05',
      certificationDetails: 'Certificate after successful completion.',
      published: true,
    },
    {
      id: 3,
      title: 'Web Development Training',
      provider: 'Udemy',
      duration: '6 Weeks',
      category: 'Web Development',
      description: 'Learn HTML, CSS, JavaScript and React.',
      skills: 'HTML, CSS, JavaScript, React',
      mode: 'Offline',
      schedule: 'Monday to Friday, 9 AM',
      startDate: '2027-02-01',
      endDate: '2027-03-15',
      fee: 1500,
      eligibility: 'Open to all students',
      enrollmentDeadline: '2027-01-25',
      certificationDetails: 'Certificate after successful completion.',
      published: true,
    },
  ])

  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  const [formData, setFormData] =
    useState<Omit<Course, 'id'>>(emptyCourse)

  const [editingId, setEditingId] = useState<number | null>(null)
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [selectedCertificate, setSelectedCertificate] =
    useState<Enrollment | null>(null)

  const studentName = 'Student Demo'
  const studentEmail = 'student@example.com'

  const publishedCourses = courses.filter((course) => course.published)

  const filteredCourses = publishedCourses.filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.provider.toLowerCase().includes(search.toLowerCase())

    const matchesFilter =
      filter === 'All' || course.category === filter

    return matchesSearch && matchesFilter
  })

  const getCourse = (courseId: number) =>
    courses.find((course) => course.id === courseId)

  const studentEnrollments = enrollments.filter(
    (item) => item.studentEmail === studentEmail
  )

  const certificates = enrollments.filter(
    (item) => item.studentEmail === studentEmail && item.certificateIssued
  )

  const updateEnrollment = (
    id: number,
    updates: Partial<Enrollment>
  ) => {
    setEnrollments((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      )
    )
  }

  const handleEnroll = (course: Course) => {
    const alreadyEnrolled = enrollments.some(
      (item) =>
        item.courseId === course.id &&
        item.studentEmail === studentEmail
    )

    if (alreadyEnrolled) {
      alert('You are already enrolled in this program.')
      return
    }

    if (
      course.enrollmentDeadline &&
      new Date(course.enrollmentDeadline + 'T23:59:59') < new Date()
    ) {
      alert('The enrollment deadline has passed.')
      return
    }

    const newEnrollment: Enrollment = {
      id: Date.now(),
      courseId: course.id,
      studentName,
      studentEmail,
      attendance: 0,
      progress: 0,
      status: 'Enrolled',
      certificateIssued: false,
    }

    setEnrollments((previous) => [...previous, newEnrollment])
    alert('Enrollment successful!')
  }

  const handleSaveCourse = () => {
    if (
      !formData.title.trim() ||
      !formData.provider.trim() ||
      !formData.duration.trim() ||
      !formData.description.trim()
    ) {
      alert('Please fill in the required fields.')
      return
    }

    if (editingId !== null) {
      setCourses((previous) =>
        previous.map((course) =>
          course.id === editingId
            ? { ...formData, id: editingId }
            : course
        )
      )
      alert('Training program updated successfully!')
    } else {
      const newCourse: Course = {
        ...formData,
        id: Date.now(),
      }

      setCourses((previous) => [...previous, newCourse])
      alert('Training program created successfully!')
    }

    setFormData(emptyCourse)
    setEditingId(null)
    setTpoTab('programs')
  }

  const handleEdit = (course: Course) => {
    const { id, ...details } = course
    setFormData(details)
    setEditingId(id)
    setTpoTab('create')
  }

  const handleDelete = (id: number) => {
    if (!window.confirm('Are you sure you want to delete this program?')) {
      return
    }

    setCourses((previous) =>
      previous.filter((course) => course.id !== id)
    )
    setEnrollments((previous) =>
      previous.filter((item) => item.courseId !== id)
    )
  }

  const togglePublish = (id: number) => {
    setCourses((previous) =>
      previous.map((course) =>
        course.id === id
          ? { ...course, published: !course.published }
          : course
      )
    )
  }

  const handleComplete = (id: number) => {
    if (!window.confirm('Mark this student as completed and issue a certificate?')) {
      return
    }

    updateEnrollment(id, {
      status: 'Completed',
      progress: 100,
      certificateIssued: true,
    })

    alert('Program completed and certificate issued!')
  }

  const downloadCertificate = (enrollment: Enrollment) => {
    const course = getCourse(enrollment.courseId)

    if (!course) return

    const certificateText = `
CERTIFICATE OF COMPLETION

This certificate is awarded to

${enrollment.studentName}

for successfully completing

${course.title}

Provided by: ${course.provider}
Duration: ${course.duration}
Completion Status: ${enrollment.status}
Attendance: ${enrollment.attendance}%

Congratulations!
    `

    const blob = new Blob([certificateText], {
      type: 'text/plain',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `${course.title}-Certificate.txt`
    link.click()

    URL.revokeObjectURL(url)
  }

  const inputClass =
    'w-full border border-slate-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 bg-white'

  const labelClass =
    'block text-sm font-semibold text-slate-700 mb-2'

  const cardClass =
    'bg-white rounded-2xl border border-slate-200 shadow-sm p-6'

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
        <button
          onClick={() => setActiveView('student')}
          className={`px-6 py-3 rounded-lg font-semibold ${
            activeView === 'student'
              ? 'bg-blue-950 text-white'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          🎓 Student View
        </button>

        <button
          onClick={() => setActiveView('tpo')}
          className={`px-6 py-3 rounded-lg font-semibold ${
            activeView === 'tpo'
              ? 'bg-blue-950 text-white'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          🏢 TPO View
        </button>
      </nav>

      <main className="max-w-7xl mx-auto p-5 md:p-8">

        {/* STUDENT VIEW */}

        {activeView === 'student' && (
          <>
            <div className="mb-7">
              <h2 className="text-2xl font-bold text-slate-800">
                Welcome, {studentName}!
              </h2>
              <p className="text-slate-500 mt-1">
                Explore training programs and manage your certifications.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
              <div className={cardClass}>
                <p className="text-slate-500">Available Programs</p>
                <h2 className="text-3xl font-bold text-blue-950 mt-3">
                  {publishedCourses.length}
                </h2>
              </div>

              <div className={cardClass}>
                <p className="text-slate-500">My Enrollments</p>
                <h2 className="text-3xl font-bold text-green-600 mt-3">
                  {studentEnrollments.length}
                </h2>
              </div>

              <div className={cardClass}>
                <p className="text-slate-500">Certificates Earned</p>
                <h2 className="text-3xl font-bold text-orange-500 mt-3">
                  {certificates.length}
                </h2>
              </div>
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

            {/* PROGRAM LIST */}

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
                          <p>📅 Start Date: {course.startDate || 'Not specified'}</p>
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
                            disabled={isEnrolled}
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
                  <div className={cardClass}>
                    No training programs found.
                  </div>
                )}
              </>
            )}

            {/* ENROLLMENTS */}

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
                            Attendance: {item.attendance}%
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

            {/* CERTIFICATES */}

            {studentTab === 'certificates' && (
              <>
                <h2 className="text-2xl font-bold text-slate-800 mb-5">
                  My Certificates
                </h2>

                {certificates.length === 0 ? (
                  <div className={cardClass}>
                    No certificates available yet. Complete a training program to earn your certificate.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {certificates.map((item) => {
                      const course = getCourse(item.courseId)
                      if (!course) return null

                      return (
                        <div key={item.id} className={cardClass}>
                          <p className="text-3xl">🏆</p>
                          <h3 className="font-bold text-lg mt-3">
                            {course.title}
                          </h3>
                          <p className="text-slate-500 mt-2">
                            Provider: {course.provider}
                          </p>

                          <div className="flex gap-3 mt-5">
                            <button
                              onClick={() => setSelectedCertificate(item)}
                              className="flex-1 bg-blue-950 text-white py-3 rounded-lg font-semibold"
                            >
                              Certificate Details
                            </button>

                            <button
                              onClick={() => downloadCertificate(item)}
                              className="flex-1 border border-blue-950 text-blue-950 py-3 rounded-lg font-semibold"
                            >
                              Download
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

        {/* TPO VIEW */}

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
              <div className={cardClass}>
                <p className="text-slate-500">Total Programs</p>
                <h2 className="text-3xl font-bold text-blue-950 mt-3">
                  {courses.length}
                </h2>
              </div>

              <div className={cardClass}>
                <p className="text-slate-500">Total Enrollments</p>
                <h2 className="text-3xl font-bold text-green-600 mt-3">
                  {enrollments.length}
                </h2>
              </div>

              <div className={cardClass}>
                <p className="text-slate-500">Completed Programs</p>
                <h2 className="text-3xl font-bold text-orange-500 mt-3">
                  {enrollments.filter((item) => item.status === 'Completed').length}
                </h2>
              </div>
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

            {/* PROGRAM MANAGEMENT */}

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
                            onClick={() => togglePublish(course.id)}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg font-semibold"
                          >
                            {course.published ? 'Unpublish' : 'Publish'}
                          </button>

                          <button
                            onClick={() => handleDelete(course.id)}
                            className="bg-red-50 text-red-600 border border-red-200 px-4 py-2 rounded-lg font-semibold"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* CREATE / EDIT TRAINING */}

            {tpoTab === 'create' && (
              <div className={cardClass}>
                <h2 className="text-xl font-bold text-slate-800 mb-6">
                  {editingId ? 'Edit Training Program' : 'Create New Training Program'}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {([
                    ['title', 'Program Title', 'text'],
                    ['provider', 'Provider', 'text'],
                    ['duration', 'Duration', 'text'],
                    ['skills', 'Skills / Technologies', 'text'],
                    ['schedule', 'Schedule', 'text'],
                    ['eligibility', 'Eligibility', 'text'],
                    ['certificationDetails', 'Certification Details', 'text'],
                  ] as const).map(([key, label, type]) => (
                    <div key={key}>
                      <label className={labelClass}>{label}</label>
                      <input
                        type={type}
                        value={formData[key]}
                        onChange={(e) =>
                          setFormData((previous) => ({
                            ...previous,
                            [key]: e.target.value,
                          }))
                        }
                        className={inputClass}
                        placeholder={`Enter ${label.toLowerCase()}`}
                      />
                    </div>
                  ))}

                  <div>
                    <label className={labelClass}>Domain</label>
                    <select
                      value={formData.category}
                      onChange={(e) =>
                        setFormData((previous) => ({
                          ...previous,
                          category: e.target.value,
                        }))
                      }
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
                      onChange={(e) =>
                        setFormData((previous) => ({
                          ...previous,
                          mode: e.target.value,
                        }))
                      }
                      className={inputClass}
                    >
                      <option>Online</option>
                      <option>Offline</option>
                      <option>Hybrid</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Start Date</label>
                    <input
                      type="date"
                      value={formData.startDate}
                      onChange={(e) =>
                        setFormData((previous) => ({
                          ...previous,
                          startDate: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>End Date</label>
                    <input
                      type="date"
                      value={formData.endDate}
                      onChange={(e) =>
                        setFormData((previous) => ({
                          ...previous,
                          endDate: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Enrollment Deadline</label>
                    <input
                      type="date"
                      value={formData.enrollmentDeadline}
                      onChange={(e) =>
                        setFormData((previous) => ({
                          ...previous,
                          enrollmentDeadline: e.target.value,
                        }))
                      }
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
                        setFormData((previous) => ({
                          ...previous,
                          fee: Math.max(0, Number(e.target.value)),
                        }))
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
                      onChange={(e) =>
                        setFormData((previous) => ({
                          ...previous,
                          description: e.target.value,
                        }))
                      }
                      className={inputClass}
                      placeholder="Enter program description"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 mt-7">
                  <button
                    onClick={handleSaveCourse}
                    className="bg-blue-950 hover:bg-blue-800 text-white px-7 py-3 rounded-xl font-semibold"
                  >
                    {editingId ? 'Save Changes' : 'Create Program'}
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

            {/* ENROLLMENT MANAGEMENT */}

            {tpoTab === 'enrollments' && (
              <>
                <h2 className="text-xl font-bold text-slate-800 mb-5">
                  Student Enrollment Management
                </h2>

                {enrollments.length === 0 ? (
                  <div className={cardClass}>
                    No students have enrolled yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto bg-white rounded-2xl border">
                    <table className="w-full text-left">
                      <thead className="bg-blue-950 text-white">
                        <tr>
                          <th className="p-4">Student</th>
                          <th className="p-4">Program</th>
                          <th className="p-4">Email</th>
                          <th className="p-4">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {enrollments.map((item) => (
                          <tr key={item.id} className="border-t">
                            <td className="p-4">{item.studentName}</td>
                            <td className="p-4">
                              {getCourse(item.courseId)?.title || 'Program unavailable'}
                            </td>
                            <td className="p-4">{item.studentEmail}</td>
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

            {/* ATTENDANCE AND PROGRESS */}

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
                          {item.studentName}
                        </h3>
                        <p className="text-blue-800 mt-1">
                          {getCourse(item.courseId)?.title || 'Program unavailable'}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
                          <div>
                            <label className={labelClass}>
                              Attendance Percentage
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={item.attendance}
                              disabled={item.status === 'Completed'}
                              onChange={(e) =>
                                updateEnrollment(item.id, {
                                  attendance: Math.min(100, Math.max(0, Number(e.target.value))),
                                })
                              }
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className={labelClass}>
                              Training Progress (%)
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={item.progress}
                              disabled={item.status === 'Completed'}
                              onChange={(e) =>
                                updateEnrollment(item.id, {
                                  progress: Math.min(100, Math.max(0, Number(e.target.value))),
                                })
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>

                        <p className="text-sm text-slate-500 mt-4">
                          Current Status: {item.status}
                        </p>

                        {item.status !== 'Completed' && (
                          <button
                            onClick={() => handleComplete(item.id)}
                            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-semibold mt-5"
                          >
                            Mark Completed
                          </button>
                        )}

                        {item.status === 'Completed' && (
                          <span className="inline-block bg-green-100 text-green-700 px-4 py-2 rounded-lg mt-4 font-semibold">
                            ✓ Completed
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* CERTIFICATE LIST */}

            {tpoTab === 'certificates' && (
              <>
                <h2 className="text-xl font-bold text-slate-800 mb-5">
                  Certificate List
                </h2>

                {enrollments.filter((item) => item.certificateIssued).length === 0 ? (
                  <div className={cardClass}>
                    No certificates have been issued yet.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {enrollments
                      .filter((item) => item.certificateIssued)
                      .map((item) => (
                        <div key={item.id} className={`${cardClass} flex flex-col md:flex-row justify-between gap-4`}>
                          <div>
                            <h3 className="font-bold text-lg">
                              {item.studentName}
                            </h3>
                            <p className="text-blue-800 mt-1">
                              {getCourse(item.courseId)?.title}
                            </p>
                            <p className="text-sm text-green-700 mt-2">
                              Certificate Issued
                            </p>
                          </div>

                          <button
                            onClick={() => setSelectedCertificate(item)}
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
      </main>

      {/* TRAINING DETAILS MODAL */}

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
                ['Start Date', selectedCourse.startDate],
                ['End Date', selectedCourse.endDate],
                ['Fee', selectedCourse.fee === 0 ? 'Free' : `₹${selectedCourse.fee}`],
                ['Eligibility', selectedCourse.eligibility],
                ['Enrollment Deadline', selectedCourse.enrollmentDeadline],
                ['Certification Details', selectedCourse.certificationDetails],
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

      {/* CERTIFICATE DETAILS MODAL */}

      {selectedCertificate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 md:p-8 max-w-xl w-full">
            <div className="text-center border-4 border-double border-blue-900 p-7">
              <p className="text-4xl">🏆</p>
              <h2 className="text-2xl font-bold text-blue-950 mt-4">
                Certificate of Completion
              </h2>

              <p className="text-slate-500 mt-5">
                This certificate is awarded to
              </p>

              <h3 className="text-2xl font-bold text-slate-800 mt-3">
                {selectedCertificate.studentName}
              </h3>

              <p className="text-slate-600 mt-5">
                For successfully completing
              </p>

              <h3 className="text-lg font-bold text-blue-900 mt-2">
                {getCourse(selectedCertificate.courseId)?.title}
              </h3>

              <p className="text-slate-600 mt-4">
                Provider: {getCourse(selectedCertificate.courseId)?.provider}
              </p>

              <p className="text-slate-600 mt-2">
                Attendance: {selectedCertificate.attendance}%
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
                Download Certificate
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
