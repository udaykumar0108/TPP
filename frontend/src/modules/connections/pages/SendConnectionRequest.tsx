
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

interface College {
  id: number
  name: string
  location: string
  courses: string[]
  status: string
}

interface ConnectionRequest {
  id: number
  collegeId?: number
  collegeName: string
  collegeLocation: string
  organizationName?: string
  organizationType?: string
  location?: string
  message: string
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled'
  requestDate: string
}

function SendConnectionRequest() {
  const navigate = useNavigate()
  const location = useLocation()

  const college = location.state as College | null

  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)

  if (!college) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50">
        <h2 className="mb-4 text-xl font-bold text-slate-800">
          College information not found
        </h2>

        <button
          onClick={() => navigate('/colleges')}
          className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
        >
          Back to Colleges
        </button>
      </div>
    )
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const existingRequests: ConnectionRequest[] = JSON.parse(
      localStorage.getItem('connectionRequests') || '[]',
    )

    // Check whether a pending request already exists
    const duplicateRequest = existingRequests.some(
      (request) =>
        (request.collegeId === college.id ||
          request.collegeName === college.name) &&
        request.status === 'Pending',
    )

    if (duplicateRequest) {
      alert('A pending connection request already exists for this college.')
      return
    }

    const newRequest: ConnectionRequest = {
      id: Date.now(),

      // College details
      collegeId: college.id,
      collegeName: college.name,
      collegeLocation: college.location,

      // Demo organization details
      organizationName: 'Demo HR Organization',
      organizationType: 'Company',
      location: 'Hyderabad, Telangana',

      // Request details
      message: message.trim(),
      status: 'Pending',
      requestDate: new Date().toLocaleDateString(),
    }

    const updatedRequests = [...existingRequests, newRequest]

    localStorage.setItem(
      'connectionRequests',
      JSON.stringify(updatedRequests),
    )

    setSubmitted(true)
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-2xl">

        <button
          onClick={() => navigate(-1)}
          className="mb-6 font-semibold text-blue-600 hover:text-blue-800"
        >
          ← Back
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

          {!submitted ? (
            <>
              <h1 className="mb-2 text-2xl font-bold text-slate-900">
                Send Connection Request
              </h1>

              <p className="mb-6 text-slate-500">
                Send a connection request to the selected college.
              </p>

              <div className="mb-6 rounded-lg bg-blue-50 p-5">
                <p className="text-sm text-blue-600">
                  Selected College
                </p>

                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  {college.name}
                </h2>

                <p className="mt-1 text-sm text-slate-600">
                  📍 {college.location}
                </p>
              </div>

              <form onSubmit={handleSubmit}>
                <label className="mb-2 block font-semibold text-slate-800">
                  Message{' '}
                  <span className="font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Introduce your organization and explain why you want to connect..."
                  rows={5}
                  maxLength={500}
                  className="w-full rounded-lg border border-slate-300 p-4 outline-none focus:border-blue-500"
                />

                <p className="mb-6 mt-1 text-right text-xs text-slate-400">
                  {message.length}/500 characters
                </p>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                  >
                    Send Request
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="py-8 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
                ✓
              </div>

              <h1 className="mb-2 text-2xl font-bold text-slate-900">
                Request Submitted!
              </h1>

              <p className="mb-4 text-slate-600">
                Your connection request to {college.name} is marked as Pending.
              </p>

              <span className="inline-block rounded-full bg-yellow-100 px-4 py-2 text-sm font-semibold text-yellow-700">
                Pending
              </span>

              <button
                onClick={() => navigate('/colleges')}
                className="mt-7 block w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Back to College Directory
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

export default SendConnectionRequest
