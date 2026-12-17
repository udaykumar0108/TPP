
import { useEffect, useState } from 'react'
import { API_BASE_URL } from '../../../config/apiBase'

interface BackendConnection {
  id: number
  company_id: number
  college_id: number
  initiated_by_user_id: number
  message: string | null
  status: string
  requested_at: string
}

interface ReceivedRequest {
  id: number
  organizationName: string
  organizationType: string
  location: string
  message: string
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled' | 'Inactive'
  requestDate: string
}

type StatusFilter =
  | 'All'
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Cancelled'
  | 'Inactive'

const API_URL = `${API_BASE_URL}/api`

const COLLEGE_ID = 1
const USER_ID = 1

// Existing test/seed connection records to hide.
// These are connection IDs, NOT company or college IDs.
const HIDDEN_CONNECTION_IDS = [1, 6]

// Temporary company details mapping.
// Replace with actual backend master data integration later.
const companyDetails: Record<
  number,
  { name: string; location: string }
> = {
  1: {
    name: 'Demo HR Organization',
    location: 'Hyderabad, Telangana',
  },
  2: {
    name: 'Sample HR Company',
    location: 'Warangal, Telangana',
  },
  3: {
    name: 'Demo HR Organization',
    location: 'Hyderabad, Telangana',
  },
}

const mapConnection = (
  item: BackendConnection,
): ReceivedRequest => {
  const company = companyDetails[item.company_id]

  return {
    id: item.id,
    organizationName:
      company?.name ?? `Company #${item.company_id}`,
    organizationType: 'Company',
    location:
      company?.location ?? `Company ID: ${item.company_id}`,
    message: item.message ?? '',
    status:
      (item.status.charAt(0) +
        item.status.slice(1).toLowerCase()) as ReceivedRequest['status'],
    requestDate: new Date(item.requested_at).toLocaleDateString(),
  }
}

function ReceivedRequests() {
  const [requests, setRequests] = useState<ReceivedRequest[]>([])
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  // Fetch received requests from FastAPI
  const fetchReceivedRequests = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(
        `${API_URL}/connections/received?college_id=${COLLEGE_ID}`,
      )

      if (!response.ok) {
        throw new Error('Failed to fetch received requests')
      }

      const data: BackendConnection[] = await response.json()

      // Hide only existing test/seed connection records.
      // Newly received requests will automatically appear.
      const visibleRequests = data.filter(
        (item) => !HIDDEN_CONNECTION_IDS.includes(item.id),
      )

      setRequests(visibleRequests.map(mapConnection))
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Something went wrong',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReceivedRequests()
  }, [])

  // Accept or reject through FastAPI
  const updateStatus = async (
    id: number,
    action: 'accept' | 'reject',
  ) => {
    const confirmAction = window.confirm(
      `Are you sure you want to ${action} this connection request?`,
    )

    if (!confirmAction) return

    try {
      setUpdatingId(id)
      setError('')

      const response = await fetch(
        `${API_URL}/connections/${id}/${action}?college_id=${COLLEGE_ID}&decision_by_user_id=${USER_ID}`,
        {
          method: 'POST',
        },
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(
          errorData.detail || `Failed to ${action} request`,
        )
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

      alert(
        `Connection request ${action === 'accept' ? 'accepted' : 'rejected'} successfully.`,
      )
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Something went wrong',
      )
    } finally {
      setUpdatingId(null)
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

  const filteredRequests =
    statusFilter === 'All'
      ? requests
      : requests.filter(
          (request) => request.status === statusFilter,
        )

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold tracking-wide text-blue-600">
              COLLEGE-HR CONNECTION
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Received Requests
            </h1>

            <p className="mt-2 text-slate-500">
              Manage connection requests received from organizations.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchReceivedRequests}
            disabled={loading}
            className="rounded-lg border border-blue-600 px-4 py-2 font-semibold text-blue-600 hover:bg-blue-50 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-5 rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-8 text-center text-slate-500">
            Loading received requests...
          </p>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <p className="text-slate-500">Total Requests</p>
                <h2 className="mt-2 text-3xl font-bold">
                  {requests.length}
                </h2>
              </div>

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <p className="text-slate-500">Pending</p>
                <h2 className="mt-2 text-3xl font-bold text-amber-600">
                  {pendingCount}
                </h2>
              </div>

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <p className="text-slate-500">Accepted</p>
                <h2 className="mt-2 text-3xl font-bold text-green-600">
                  {acceptedCount}
                </h2>
              </div>

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <p className="text-slate-500">Rejected</p>
                <h2 className="mt-2 text-3xl font-bold text-red-600">
                  {rejectedCount}
                </h2>
              </div>

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <p className="text-slate-500">Cancelled</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-600">
                  {cancelledCount}
                </h2>
              </div>

            </div>

            {/* Request History */}
            <div className="mt-8 overflow-hidden rounded-xl border bg-white shadow-sm">

              <div className="flex flex-col gap-4 border-b p-6 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-xl font-bold text-slate-800">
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
                      setStatusFilter(event.target.value as StatusFilter)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm"
                  >
                    <option value="All">All Requests</option>
                    <option value="Pending">Pending</option>
                    <option value="Accepted">Accepted</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {filteredRequests.length === 0 ? (
                <p className="p-8 text-center text-slate-500">
                  No {statusFilter === 'All' ? '' : statusFilter.toLowerCase() + ' '}
                  requests found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="p-4">Organization</th>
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
                              {request.organizationName}
                            </p>

                            <p className="text-sm text-slate-500">
                              {request.organizationType} · {request.location}
                            </p>
                          </td>

                          <td className="max-w-xs p-4 text-sm text-slate-600">
                            {request.message || request.organizationName}
                          </td>

                          <td className="whitespace-nowrap p-4 text-sm text-slate-600">
                            {request.requestDate}
                          </td>

                          <td className="p-4">
                            <span
                              className={`rounded-full px-3 py-1 text-sm font-semibold ${
                                request.status === 'Accepted'
                                  ? 'bg-green-100 text-green-700'
                                  : request.status === 'Rejected'
                                    ? 'bg-red-100 text-red-700'
                                    : request.status === 'Cancelled'
                                      ? 'bg-slate-100 text-slate-600'
                                      : request.status === 'Inactive'
                                        ? 'bg-gray-100 text-gray-600'
                                        : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {request.status}
                            </span>
                          </td>

                          <td className="p-4">
                            {request.status === 'Pending' ? (
                              <div className="flex gap-2">

                                <button
                                  type="button"
                                  disabled={updatingId === request.id}
                                  onClick={() =>
                                    updateStatus(request.id, 'accept')
                                  }
                                  className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                                >
                                  {updatingId === request.id
                                    ? 'Updating...'
                                    : 'Accept'}
                                </button>

                                <button
                                  type="button"
                                  disabled={updatingId === request.id}
                                  onClick={() =>
                                    updateStatus(request.id, 'reject')
                                  }
                                  className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                                >
                                  Reject
                                </button>

                              </div>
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
          </>
        )}
      </div>
    </div>
  )
}

export default ReceivedRequests
