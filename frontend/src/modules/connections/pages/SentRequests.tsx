
import { useEffect, useState } from 'react'
import { API_BASE_URL } from '../../../config/apiBase'

interface ConnectionRequest {
  id: number
  collegeName: string
  collegeLocation: string
  message: string
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled'
  requestDate: string
}

interface BackendConnection {
  id: number
  company_id: number
  college_id: number
  initiated_by_user_id: number
  message: string | null
  status: string
  requested_at: string
}

const API_URL = `${API_BASE_URL}/api`

const COMPANY_ID = 3
const USER_ID = 3

// Existing test/seed records to hide.
// These are connection IDs, NOT college IDs.
const HIDDEN_CONNECTION_IDS = [3, 6]

const collegeDetails: Record<
  number,
  { name: string; location: string }
> = {
  1: {
    name: 'ABC Engineering College',
    location: 'Hyderabad, Telangana',
  },
  2: {
    name: 'XYZ Institute of Technology',
    location: 'Warangal, Telangana',
  },
  3: {
    name: 'Sri Venkateswara College',
    location: 'Vijayawada, Andhra Pradesh',
  },
}

const mapConnection = (
  item: BackendConnection,
): ConnectionRequest => {
  const college = collegeDetails[item.college_id]

  return {
    id: item.id,
    collegeName: college?.name ?? `College #${item.college_id}`,
    collegeLocation:
      college?.location ?? `College ID: ${item.college_id}`,
    message: item.message ?? '',
    status:
      (item.status.charAt(0) +
        item.status.slice(1).toLowerCase()) as ConnectionRequest['status'],
    requestDate: new Date(item.requested_at).toLocaleDateString(),
  }
}

function SentRequests() {
  const [requests, setRequests] = useState<ConnectionRequest[]>([])
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled'
  >('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch sent requests from FastAPI
  useEffect(() => {
    const fetchSentRequests = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(
          `${API_URL}/connections/sent?company_id=${COMPANY_ID}`,
        )

        if (!response.ok) {
          throw new Error('Failed to fetch sent requests')
        }

        const data: BackendConnection[] = await response.json()

        // Hide only the existing test/seed connection records.
        // All newly created requests will remain visible.
        const visibleRequests = data.filter(
          (item) => !HIDDEN_CONNECTION_IDS.includes(item.id),
        )

        setRequests(visibleRequests.map(mapConnection))
      } catch (error) {
        console.error('Error fetching sent requests:', error)
        setError(
          error instanceof Error
            ? error.message
            : 'Unable to load sent requests',
        )
      } finally {
        setLoading(false)
      }
    }

    fetchSentRequests()
  }, [])

  // Cancel request through backend
  const handleCancel = async (id: number) => {
    const confirmCancel = window.confirm(
      'Are you sure you want to cancel this connection request?',
    )

    if (!confirmCancel) return

    try {
      const response = await fetch(
        `${API_URL}/connections/${id}/cancel?company_id=${COMPANY_ID}&initiated_by_user_id=${USER_ID}`,
        {
          method: 'POST',
        },
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Failed to cancel request')
      }

      const updatedConnection: BackendConnection =
        await response.json()

      setRequests((previousRequests) =>
        previousRequests.map((request) =>
          request.id === id
            ? mapConnection(updatedConnection)
            : request,
        ),
      )

      alert('Connection request cancelled successfully.')
    } catch (error) {
      console.error('Cancel error:', error)

      alert(
        error instanceof Error
          ? error.message
          : 'Something went wrong',
      )
    }
  }

  // Summary counts
  const pendingCount = requests.filter(
    (request) => request.status === 'Pending',
  ).length

  const acceptedCount = requests.filter(
    (request) => request.status === 'Accepted',
  ).length

  const rejectedCount = requests.filter(
    (request) => request.status === 'Rejected',
  ).length

  const cancelledCount = requests.filter(
    (request) => request.status === 'Cancelled',
  ).length

  // Filter requests based on selected status
  const filteredRequests =
    statusFilter === 'All'
      ? requests
      : requests.filter(
          (request) => request.status === statusFilter,
        )

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">
            College–HR Connection
          </p>

          <h1 className="text-3xl font-bold text-slate-900">
            Sent Requests
          </h1>

          <p className="mt-2 text-slate-500">
            Track the connection requests sent to colleges.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Requests</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              {requests.length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Pending</p>
            <h2 className="mt-2 text-2xl font-bold text-yellow-600">
              {pendingCount}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Accepted</p>
            <h2 className="mt-2 text-2xl font-bold text-green-600">
              {acceptedCount}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Rejected</p>
            <h2 className="mt-2 text-2xl font-bold text-red-600">
              {rejectedCount}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Cancelled</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-600">
              {cancelledCount}
            </h2>
          </div>

        </div>

        {/* Request History */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="flex flex-col gap-4 border-b p-5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-bold text-slate-800">
              Request History
            </h2>

            {/* Status Filter */}
            <div className="flex items-center gap-3">
              <label
                htmlFor="statusFilter"
                className="text-sm font-medium text-slate-600"
              >
                Filter:
              </label>

              <select
                id="statusFilter"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as typeof statusFilter,
                  )
                }
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="All">All Requests</option>
                <option value="Pending">Pending</option>
                <option value="Accepted">Accepted</option>
                <option value="Rejected">Rejected</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-500">
              Loading sent requests...
            </div>
          ) : error ? (
            <div className="p-12 text-center text-red-600">
              {error}
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No {statusFilter === 'All' ? '' : statusFilter.toLowerCase() + ' '}
              requests found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-4">College</th>
                    <th className="p-4">Message</th>
                    <th className="p-4">Request Date</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRequests.map((request) => (
                    <tr key={request.id} className="border-t">
                      <td className="p-4">
                        <p className="font-semibold text-slate-800">
                          {request.collegeName}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {request.collegeLocation}
                        </p>
                      </td>

                      <td className="max-w-xs p-4 text-slate-600">
                        {request.message || request.collegeName}
                      </td>

                      <td className="whitespace-nowrap p-4 text-slate-600">
                        {request.requestDate}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-sm font-semibold ${
                            request.status === 'Pending'
                              ? 'bg-yellow-100 text-yellow-700'
                              : request.status === 'Cancelled'
                                ? 'bg-red-100 text-red-700'
                                : request.status === 'Accepted'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {request.status}
                        </span>
                      </td>

                      <td className="p-4">
                        {request.status === 'Pending' ? (
                          <button
                            type="button"
                            onClick={() => handleCancel(request.id)}
                            className="font-semibold text-red-600 hover:text-red-800"
                          >
                            Cancel
                          </button>
                        ) : (
                          <span className="text-sm text-slate-400">
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SentRequests
