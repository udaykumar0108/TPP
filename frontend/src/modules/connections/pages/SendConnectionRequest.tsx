
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '../../../config/apiBase'

interface College {
  id: number
  name: string
  location: string
  courses: string[]
  status: string
}

interface ConnectionResponse {
  id: number
  company_id: number
  college_id: number
  initiated_by_user_id: number
  message: string | null
  status: string
  requested_at: string
}

function SendConnectionRequest() {
  const navigate = useNavigate()
  const location = useLocation()

  const college = location.state as College | null

  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [connection, setConnection] =
    useState<ConnectionResponse | null>(null)

  // Temporary testing IDs.
  // Replace these after master module integration.
  const COMPANY_ID = 3
  const USER_ID = 3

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

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/connections`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            company_id: COMPANY_ID,
            college_id: college.id,
            initiated_by_user_id: USER_ID,
            message: message.trim() || null,
          }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to send connection request.',
        )
      }

      setConnection(data as ConnectionResponse)
      setSubmitted(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setLoading(false)
    }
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

                {error && (
                  <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? 'Sending...' : 'Send Request'}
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
                Your connection request to {college.name} was saved successfully.
              </p>

              <span className="inline-block rounded-full bg-yellow-100 px-4 py-2 text-sm font-semibold text-yellow-700">
                {connection?.status}
              </span>

              <p className="mt-3 text-sm text-slate-500">
                Connection ID: {connection?.id}
              </p>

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
