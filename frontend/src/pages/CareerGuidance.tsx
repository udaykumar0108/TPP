
import { useState } from 'react'

type Mentor = {
  id: number
  name: string
  expertise: string
  experience: string
  email: string
  bio: string
  services: string
  availability: string[]
}

type Session = {
  id: number
  mentorId: number
  studentName: string
  date: string
  time: string
  topic: string
  status: 'Confirmed' | 'Cancelled' | 'Completed'
  feedback?: string
  rating?: number
}

function CareerGuidance() {
  const [activeTab, setActiveTab] = useState('Student')

  const defaultSlots = ['10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM']

  const [mentors, setMentors] = useState<Mentor[]>([
    {
      id: 1,
      name: 'Ananya Rao',
      expertise: 'Career Planning',
      experience: '8 years',
      email: 'ananya.rao@example.com',
      bio: 'Experienced career mentor who helps students choose the right career path.',
      services: 'Career planning, resume review, goal setting and career development.',
      availability: defaultSlots,
    },
    {
      id: 2,
      name: 'Rahul Sharma',
      expertise: 'Software Development',
      experience: '6 years',
      email: 'rahul.sharma@example.com',
      bio: 'Software professional who guides students in building technical careers.',
      services: 'Programming guidance, project advice, coding skills and technical interviews.',
      availability: defaultSlots,
    },
    {
      id: 3,
      name: 'Priya Kumar',
      expertise: 'Interview Preparation',
      experience: '5 years',
      email: 'priya.kumar@example.com',
      bio: 'Mentor who helps students improve confidence and interview performance.',
      services: 'Mock interviews, communication skills, aptitude and interview preparation.',
      availability: defaultSlots,
    },
  ])

  const [sessions, setSessions] = useState<Session[]>([])
  const [search, setSearch] = useState('')
  const [studentName, setStudentName] = useState('')
  const [selectedMentor, setSelectedMentor] = useState('')
  const [sessionDate, setSessionDate] = useState('')
  const [sessionTime, setSessionTime] = useState('')
  const [topic, setTopic] = useState('')
  const [selectedProfile, setSelectedProfile] = useState<Mentor | null>(null)
  const [expandedSession, setExpandedSession] = useState<number | null>(null)

  const [mentorName, setMentorName] = useState('')
  const [expertise, setExpertise] = useState('')
  const [experience, setExperience] = useState('')
  const [email, setEmail] = useState('')
  const [bio, setBio] = useState('')
  const [services, setServices] = useState('')

  const [rescheduleId, setRescheduleId] = useState<number | null>(null)
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')

  const [feedbackSessionId, setFeedbackSessionId] = useState<number | null>(null)
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackRating, setFeedbackRating] = useState('5')

  const today = new Date().toLocaleDateString('en-CA')

  const filteredMentors = mentors.filter((mentor) =>
    `${mentor.name} ${mentor.expertise} ${mentor.services}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const mySessions = sessions.filter(
    (session) =>
      studentName.trim() !== '' &&
      session.studentName.toLowerCase() === studentName.trim().toLowerCase()
  )

  function addMentor() {
    if (!mentorName.trim() || !expertise.trim() || !experience.trim() || !email.trim()) {
      alert('Please fill in all required mentor details.')
      return
    }

    setMentors((current) => [
      ...current,
      {
        id: Date.now(),
        name: mentorName.trim(),
        expertise: expertise.trim(),
        experience: experience.trim(),
        email: email.trim(),
        bio: bio.trim() || 'Experienced mentor ready to guide students.',
        services: services.trim() || expertise.trim(),
        availability: defaultSlots,
      },
    ])

    setMentorName('')
    setExpertise('')
    setExperience('')
    setEmail('')
    setBio('')
    setServices('')
    alert('Mentor added successfully!')
  }

  function deleteMentor(id: number) {
    if (!window.confirm('Are you sure you want to delete this mentor?')) return
    setMentors((current) => current.filter((mentor) => mentor.id !== id))
    setSessions((current) =>
      current.map((session) =>
        session.mentorId === id && session.status === 'Confirmed'
          ? { ...session, status: 'Cancelled' }
          : session
      )
    )
  }

  function isSlotTaken(
    mentorId: number,
    date: string,
    time: string,
    exceptId?: number
  ) {
    return sessions.some(
      (session) =>
        session.id !== exceptId &&
        session.mentorId === mentorId &&
        session.date === date &&
        session.time === time &&
        session.status === 'Confirmed'
    )
  }

  function bookSession() {
    if (!studentName.trim() || !selectedMentor || !sessionDate || !sessionTime || !topic.trim()) {
      alert('Please fill in all session details.')
      return
    }

    if (sessionDate < today) {
      alert('Please select today or a future date.')
      return
    }

    const mentorId = Number(selectedMentor)

    if (isSlotTaken(mentorId, sessionDate, sessionTime)) {
      alert('This time slot is already booked. Please select another slot.')
      return
    }

    setSessions((current) => [
      ...current,
      {
        id: Date.now(),
        mentorId,
        studentName: studentName.trim(),
        date: sessionDate,
        time: sessionTime,
        topic: topic.trim(),
        status: 'Confirmed',
      },
    ])

    setSelectedMentor('')
    setSessionDate('')
    setSessionTime('')
    setTopic('')
    alert('Mentorship request submitted and session confirmed!')
  }

  function cancelSession(id: number) {
    if (!window.confirm('Are you sure you want to cancel this session?')) return

    setSessions((current) =>
      current.map((session) =>
        session.id === id ? { ...session, status: 'Cancelled' } : session
      )
    )
  }

  function saveReschedule(id: number) {
    const session = sessions.find((item) => item.id === id)
    if (!session || !newDate || !newTime) {
      alert('Please select a new date and time.')
      return
    }

    if (newDate < today) {
      alert('Please select today or a future date.')
      return
    }

    if (isSlotTaken(session.mentorId, newDate, newTime, id)) {
      alert('This time slot is already booked.')
      return
    }

    setSessions((current) =>
      current.map((item) =>
        item.id === id ? { ...item, date: newDate, time: newTime } : item
      )
    )

    setRescheduleId(null)
    setNewDate('')
    setNewTime('')
    alert('Session rescheduled successfully!')
  }

  function submitFeedback(id: number) {
    if (!feedbackText.trim()) {
      alert('Please enter your feedback.')
      return
    }

    setSessions((current) =>
      current.map((session) =>
        session.id === id
          ? {
              ...session,
              feedback: feedbackText.trim(),
              rating: Number(feedbackRating),
            }
          : session
      )
    )

    setFeedbackSessionId(null)
    setFeedbackText('')
    setFeedbackRating('5')
    alert('Thank you! Your feedback has been submitted.')
  }

  function markCompleted(id: number) {
    setSessions((current) =>
      current.map((session) =>
        session.id === id ? { ...session, status: 'Completed' } : session
      )
    )
    alert('Session marked as completed.')
  }

  const resources = [
    ['📄', 'Resume Building', 'Learn how to create a professional resume.'],
    ['🎤', 'Interview Preparation', 'Improve your interview skills and confidence.'],
    ['🎯', 'Career Planning', 'Explore career paths and future opportunities.'],
    ['💻', 'Technical Skills', 'Develop technical skills required by companies.'],
    ['🗣️', 'Communication Skills', 'Improve your speaking and communication skills.'],
    ['🎓', 'Higher Education', 'Get guidance about higher studies and entrance exams.'],
  ]

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-gradient-to-r from-blue-950 to-blue-800 text-white px-6 py-8 md:px-10">
        <p className="text-blue-200 text-sm font-semibold uppercase tracking-wider">
          Training & Placement Portal
        </p>
        <h1 className="text-2xl md:text-3xl font-bold mt-2">
          Career Guidance & Mentorship
        </h1>
        <p className="text-blue-100 mt-2">
          Get career advice, connect with mentors and plan your future.
        </p>
      </header>

      <nav className="bg-white px-6 py-4 flex flex-wrap gap-3 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('Student')}
          className={`px-6 py-3 rounded-lg font-semibold ${
            activeTab === 'Student' ? 'bg-blue-950 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          🎓 Student View
        </button>
        <button
          onClick={() => setActiveTab('TPO')}
          className={`px-6 py-3 rounded-lg font-semibold ${
            activeTab === 'TPO' ? 'bg-blue-950 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          🏢 TPO View
        </button>
      </nav>

      <main className="max-w-7xl mx-auto p-5 md:p-8">
        {activeTab === 'Student' ? (
          <>
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-800">
                Welcome to Career Guidance!
              </h2>
              <p className="text-slate-500 mt-1">
                Build your skills and get support from experienced mentors.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-9">
              <div className="bg-white rounded-2xl shadow-sm border p-6">
                <p className="text-slate-500 font-medium">Available Mentors</p>
                <h2 className="text-3xl font-bold text-blue-950 mt-3">{mentors.length}</h2>
              </div>
              <div className="bg-white rounded-2xl shadow-sm border p-6">
                <p className="text-slate-500 font-medium">My Sessions</p>
                <h2 className="text-3xl font-bold text-green-600 mt-3">{mySessions.length}</h2>
              </div>
              <div className="bg-white rounded-2xl shadow-sm border p-6">
                <p className="text-slate-500 font-medium">Career Resources</p>
                <h2 className="text-3xl font-bold text-orange-500 mt-3">{resources.length}</h2>
              </div>
            </div>

            <section className="mb-10">
              <h2 className="text-xl font-bold text-slate-800 mb-5">Career Guidance Resources</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {resources.map(([icon, title, description]) => (
                  <div key={title} className="bg-white p-6 rounded-2xl border shadow-sm">
                    <div className="text-3xl mb-4">{icon}</div>
                    <h3 className="font-bold text-lg text-slate-800 mb-2">{title}</h3>
                    <p className="text-slate-600">{description}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mb-10">
              <h2 className="text-xl font-bold text-slate-800 mb-2">Mentor Directory</h2>
              <p className="text-slate-500 mb-5">Search mentors by name or expertise and view their profiles.</p>

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="🔍 Search by mentor name or expertise..."
                className="w-full md:w-96 border rounded-xl p-3 mb-6 bg-white"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredMentors.map((mentor) => (
                  <div key={mentor.id} className="bg-white p-6 rounded-2xl border shadow-sm">
                    <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-900 flex items-center justify-center text-xl font-bold mb-4">
                      {mentor.name.charAt(0)}
                    </div>
                    <h3 className="font-bold text-lg text-slate-800">{mentor.name}</h3>
                    <p className="text-blue-800 font-medium mt-2">{mentor.expertise}</p>
                    <p className="text-slate-600 mt-2">💼 {mentor.experience} experience</p>
                    <p className="text-sm text-slate-500 mt-2 break-all">{mentor.email}</p>
                    <button
                      onClick={() => setSelectedProfile(mentor)}
                      className="mt-5 w-full bg-blue-950 hover:bg-blue-800 text-white p-3 rounded-xl font-semibold"
                    >
                      View Mentor Profile
                    </button>
                  </div>
                ))}
                {filteredMentors.length === 0 && (
                  <p className="bg-white rounded-xl p-8 text-slate-500">No mentors found.</p>
                )}
              </div>
            </section>

            {selectedProfile && (
              <section className="mb-10 bg-white border rounded-2xl p-6 shadow-sm">
                <div className="flex justify-between items-center gap-3">
                  <h2 className="text-xl font-bold text-slate-800">Mentor Profile</h2>
                  <button onClick={() => setSelectedProfile(null)} className="text-red-600 font-semibold">
                    Close ✕
                  </button>
                </div>
                <h3 className="text-lg font-bold mt-5">{selectedProfile.name}</h3>
                <p className="text-blue-800 font-semibold mt-2">{selectedProfile.expertise}</p>
                <p className="mt-2">Experience: {selectedProfile.experience}</p>
                <p className="mt-2">Email: {selectedProfile.email}</p>
                <h4 className="font-bold mt-5">About the Mentor</h4>
                <p className="text-slate-600 mt-2">{selectedProfile.bio}</p>
                <h4 className="font-bold mt-5">Expertise and Services</h4>
                <p className="text-slate-600 mt-2">{selectedProfile.services}</p>
                <h4 className="font-bold mt-5">Available Time Slots</h4>
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedProfile.availability.map((slot) => (
                    <span key={slot} className="bg-green-100 text-green-800 px-3 py-2 rounded-lg text-sm">
                      {slot}
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section className="mb-10">
              <h2 className="text-xl font-bold text-slate-800 mb-2">Availability Calendar & Mentorship Request</h2>
              <p className="text-slate-500 mb-5">Choose a mentor, date and available time slot to request a session.</p>

              <div className="max-w-2xl bg-white border rounded-2xl p-6 md:p-8 shadow-sm space-y-5">
                <div>
                  <label className="block text-sm font-semibold mb-2">Your Name</label>
                  <input
                    value={studentName}
                    onChange={(event) => setStudentName(event.target.value)}
                    placeholder="Enter your name"
                    className="w-full border rounded-xl p-3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">Select Mentor</label>
                  <select
                    value={selectedMentor}
                    onChange={(event) => {
                      setSelectedMentor(event.target.value)
                      setSessionTime('')
                    }}
                    className="w-full border rounded-xl p-3 bg-white"
                  >
                    <option value="">Select a mentor</option>
                    {mentors.map((mentor) => (
                      <option key={mentor.id} value={mentor.id}>
                        {mentor.name} - {mentor.expertise}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">Choose Session Date</label>
                  <input
                    type="date"
                    min={today}
                    value={sessionDate}
                    onChange={(event) => {
                      setSessionDate(event.target.value)
                      setSessionTime('')
                    }}
                    className="w-full border rounded-xl p-3"
                  />
                </div>

                {selectedMentor && sessionDate && (
                  <div>
                    <label className="block text-sm font-semibold mb-2">Available Time Slots</label>
                    <div className="grid grid-cols-2 gap-3">
                      {(mentors.find((mentor) => mentor.id === Number(selectedMentor))?.availability ?? []).map((slot) => {
                        const booked = isSlotTaken(Number(selectedMentor), sessionDate, slot)
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={booked}
                            onClick={() => setSessionTime(slot)}
                            className={`p-3 rounded-xl border font-semibold ${
                              booked
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : sessionTime === slot
                                  ? 'bg-blue-950 text-white'
                                  : 'bg-green-50 text-green-800 border-green-200'
                            }`}
                          >
                            {slot} {booked ? '(Booked)' : ''}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold mb-2">Session Topic</label>
                  <input
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    placeholder="Enter session topic"
                    className="w-full border rounded-xl p-3"
                  />
                </div>

                <button
                  onClick={bookSession}
                  className="w-full bg-blue-950 hover:bg-blue-800 text-white p-3 rounded-xl font-semibold"
                >
                  Submit Mentorship Request →
                </button>
              </div>
            </section>

            <section className="mb-10">
              <h2 className="text-xl font-bold text-slate-800 mb-2">My Sessions & Session History</h2>
              <p className="text-slate-500 mb-5">View, manage and give feedback on your mentorship sessions.</p>

              {mySessions.length === 0 ? (
                <div className="bg-white rounded-2xl border p-8 text-center text-slate-500">
                  Enter your name and book a session to see your sessions here.
                </div>
              ) : (
                <div className="space-y-4">
                  {mySessions.map((session) => {
                    const mentor = mentors.find((item) => item.id === session.mentorId)
                    return (
                      <div key={session.id} className="bg-white border rounded-2xl p-6 shadow-sm">
                        <div className="flex flex-wrap justify-between gap-3">
                          <div>
                            <h3 className="font-bold text-lg">{mentor?.name ?? 'Mentor unavailable'}</h3>
                            <p className="text-slate-600 mt-2">{session.topic}</p>
                          </div>
                          <span className={`px-3 py-2 rounded-lg text-sm font-semibold h-fit ${
                            session.status === 'Confirmed'
                              ? 'bg-green-100 text-green-700'
                              : session.status === 'Completed'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-red-100 text-red-700'
                          }`}>
                            {session.status}
                          </span>
                        </div>

                        <p className="mt-3"><strong>Date:</strong> {session.date}</p>
                        <p className="mt-2"><strong>Time:</strong> {session.time}</p>

                        <button
                          onClick={() => setExpandedSession(expandedSession === session.id ? null : session.id)}
                          className="mt-4 text-blue-800 font-semibold"
                        >
                          {expandedSession === session.id ? 'Hide Session Details' : 'View Session Details'}
                        </button>

                        {expandedSession === session.id && (
                          <div className="mt-4 bg-slate-50 rounded-xl p-4">
                            <p><strong>Student:</strong> {session.studentName}</p>
                            <p className="mt-2"><strong>Mentor:</strong> {mentor?.name ?? 'Mentor unavailable'}</p>
                            <p className="mt-2"><strong>Expertise:</strong> {mentor?.expertise ?? 'Not available'}</p>
                            <p className="mt-2"><strong>Topic:</strong> {session.topic}</p>
                            <p className="mt-2"><strong>Status:</strong> {session.status}</p>
                          </div>
                        )}

                        {session.status === 'Confirmed' && (
                          <div className="flex flex-wrap gap-3 mt-5">
                            <button
                              onClick={() => {
                                setRescheduleId(session.id)
                                setNewDate(session.date)
                                setNewTime(session.time)
                              }}
                              className="bg-blue-50 text-blue-800 border border-blue-200 px-4 py-2 rounded-lg font-semibold"
                            >
                              Reschedule
                            </button>
                            <button
                              onClick={() => cancelSession(session.id)}
                              className="bg-red-50 text-red-700 border border-red-200 px-4 py-2 rounded-lg font-semibold"
                            >
                              Cancel Session
                            </button>
                          </div>
                        )}

                        {rescheduleId === session.id && (
                          <div className="mt-5 bg-slate-50 p-4 rounded-xl space-y-3">
                            <h4 className="font-bold">Reschedule Session</h4>
                            <input
                              type="date"
                              min={today}
                              value={newDate}
                              onChange={(event) => {
                                setNewDate(event.target.value)
                                setNewTime('')
                              }}
                              className="w-full border rounded-lg p-3"
                            />
                            <select
                              value={newTime}
                              onChange={(event) => setNewTime(event.target.value)}
                              className="w-full border rounded-lg p-3 bg-white"
                            >
                              <option value="">Select new time</option>
                              {(mentors.find((item) => item.id === session.mentorId)?.availability ?? []).map((slot) => (
                                <option
                                  key={slot}
                                  value={slot}
                                  disabled={isSlotTaken(session.mentorId, newDate, slot, session.id)}
                                >
                                  {slot} {isSlotTaken(session.mentorId, newDate, slot, session.id) ? '(Booked)' : ''}
                                </option>
                              ))}
                            </select>
                            <div className="flex gap-3">
                              <button onClick={() => saveReschedule(session.id)} className="bg-blue-950 text-white px-4 py-2 rounded-lg">
                                Save Changes
                              </button>
                              <button onClick={() => setRescheduleId(null)} className="bg-slate-200 px-4 py-2 rounded-lg">
                                Close
                              </button>
                            </div>
                          </div>
                        )}

                        {session.status === 'Completed' && !session.feedback && (
                          <button
                            onClick={() => {
                              setFeedbackSessionId(session.id)
                              setFeedbackText('')
                            }}
                            className="mt-5 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-semibold"
                          >
                            Submit Feedback
                          </button>
                        )}

                        {feedbackSessionId === session.id && (
                          <div className="mt-5 bg-slate-50 p-4 rounded-xl space-y-3">
                            <h4 className="font-bold">Mentorship Feedback</h4>
                            <label className="block text-sm font-semibold">Rating</label>
                            <select
                              value={feedbackRating}
                              onChange={(event) => setFeedbackRating(event.target.value)}
                              className="w-full border rounded-lg p-3 bg-white"
                            >
                              <option value="5">5 - Excellent</option>
                              <option value="4">4 - Very Good</option>
                              <option value="3">3 - Good</option>
                              <option value="2">2 - Average</option>
                              <option value="1">1 - Poor</option>
                            </select>
                            <label className="block text-sm font-semibold">Your Comments</label>
                            <textarea
                              value={feedbackText}
                              onChange={(event) => setFeedbackText(event.target.value)}
                              placeholder="Write your feedback..."
                              className="w-full border rounded-lg p-3"
                              rows={3}
                            />
                            <div className="flex gap-3">
                              <button onClick={() => submitFeedback(session.id)} className="bg-blue-950 text-white px-4 py-2 rounded-lg">
                                Submit Feedback
                              </button>
                              <button onClick={() => setFeedbackSessionId(null)} className="bg-slate-200 px-4 py-2 rounded-lg">
                                Close
                              </button>
                            </div>
                          </div>
                        )}

                        {session.feedback && (
                          <div className="mt-5 bg-green-50 border border-green-200 rounded-xl p-4">
                            <p className="font-bold text-green-800">Feedback Submitted</p>
                            <p className="mt-2">Rating: {session.rating}/5</p>
                            <p className="mt-2">{session.feedback}</p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-800">TPO Mentor Management</h2>
              <p className="text-slate-500 mt-1">Manage mentors and monitor student sessions.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
              <div className="bg-white rounded-2xl border shadow-sm p-6">
                <p className="text-slate-500 font-medium">Total Mentors</p>
                <h2 className="text-3xl font-bold text-blue-950 mt-3">{mentors.length}</h2>
              </div>
              <div className="bg-white rounded-2xl border shadow-sm p-6">
                <p className="text-slate-500 font-medium">Total Sessions</p>
                <h2 className="text-3xl font-bold text-green-600 mt-3">{sessions.length}</h2>
              </div>
              <div className="bg-white rounded-2xl border shadow-sm p-6">
                <p className="text-slate-500 font-medium">Feedback Received</p>
                <h2 className="text-3xl font-bold text-orange-500 mt-3">
                  {sessions.filter((session) => session.feedback).length}
                </h2>
              </div>
            </div>

            <section className="bg-white rounded-2xl border shadow-sm p-6 md:p-8 mb-9">
              <h2 className="text-xl font-bold text-slate-800 mb-6">➕ Add New Mentor</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold mb-2">Mentor Name *</label>
                  <input value={mentorName} onChange={(event) => setMentorName(event.target.value)} placeholder="Enter mentor name" className="w-full border rounded-xl p-3" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Area of Expertise *</label>
                  <input value={expertise} onChange={(event) => setExpertise(event.target.value)} placeholder="Enter expertise" className="w-full border rounded-xl p-3" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Experience *</label>
                  <input value={experience} onChange={(event) => setExperience(event.target.value)} placeholder="Example: 5 years" className="w-full border rounded-xl p-3" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Email Address *</label>
                  <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter email address" className="w-full border rounded-xl p-3" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Mentor Bio</label>
                  <textarea value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Write a short mentor profile" className="w-full border rounded-xl p-3" rows={3} />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Services Offered</label>
                  <textarea value={services} onChange={(event) => setServices(event.target.value)} placeholder="Enter mentor services and skills" className="w-full border rounded-xl p-3" rows={3} />
                </div>
              </div>
              <button onClick={addMentor} className="bg-blue-950 hover:bg-blue-800 text-white px-7 py-3 rounded-xl font-semibold mt-6">
                + Add Mentor
              </button>
            </section>

            <section className="mb-10">
              <h2 className="text-xl font-bold text-slate-800 mb-5">All Mentors ({mentors.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {mentors.map((mentor) => (
                  <div key={mentor.id} className="bg-white p-6 rounded-2xl border shadow-sm">
                    <h3 className="font-bold text-lg">{mentor.name}</h3>
                    <p className="text-blue-800 mt-2">{mentor.expertise}</p>
                    <p className="text-slate-600 mt-2">{mentor.experience} experience</p>
                    <p className="text-sm text-slate-500 mt-2 break-all">{mentor.email}</p>
                    <p className="text-sm text-slate-600 mt-3">{mentor.services}</p>
                    <button onClick={() => deleteMentor(mentor.id)} className="mt-5 w-full bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 px-4 py-3 rounded-xl font-semibold">
                      Delete Mentor
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-2xl border shadow-sm p-6">
              <h2 className="text-xl font-bold text-slate-800 mb-5">Mentorship Session Management ({sessions.length})</h2>
              {sessions.length === 0 ? (
                <p className="text-slate-500">No mentorship sessions booked yet.</p>
              ) : (
                <div className="space-y-4">
                  {sessions.map((session) => {
                    const mentor = mentors.find((item) => item.id === session.mentorId)
                    return (
                      <div key={session.id} className="border rounded-xl p-5">
                        <div className="flex flex-wrap justify-between gap-3">
                          <h3 className="font-bold">{session.studentName} – {mentor?.name ?? 'Mentor unavailable'}</h3>
                          <span className="bg-slate-100 px-3 py-1 rounded-lg text-sm">{session.status}</span>
                        </div>
                        <p className="mt-2">Date: {session.date} at {session.time}</p>
                        <p className="mt-2">Topic: {session.topic}</p>
                        {session.status === 'Confirmed' && (
                          <button onClick={() => markCompleted(session.id)} className="mt-4 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-semibold">
                            Mark Completed
                          </button>
                        )}
                        {session.feedback && (
                          <div className="mt-4 bg-green-50 p-4 rounded-lg">
                            <p className="font-bold">Student Feedback – {session.rating}/5</p>
                            <p className="mt-2">{session.feedback}</p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  )
}

export default CareerGuidance
