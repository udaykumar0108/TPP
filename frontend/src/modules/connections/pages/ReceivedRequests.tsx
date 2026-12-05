
import { useEffect, useState } from 'react'

interface ReceivedRequest {
  id: number
  collegeId?: number
  collegeName: string
  collegeLocation: string
  organizationName: string
  organizationType: string
  location: string
  message: string
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled'
  requestDate: string
}

type StatusFilter = 'All' | 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled'

function ReceivedRequests() {
  const [requests, setRequests] = useState<ReceivedRequest[]>([])
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')

  // Load requests from shared localStorage
  useEffect(() => {
    const loadRequests = () => {
      const savedRequests = localStorage.getItem('connectionRequests')

      if (savedRequests) {
        try {
          const parsedRequests: ReceivedRequest[] = JSON.parse(savedRequests)
          setRequests(parsedRequests)
        } catch {
          setRequests([])
        }
      } else {
        setRequests([])
      }
    }

    loadRequests()

    // Refresh when localStorage changes in another tab
    window.addEventListener('storage', loadRequests)

    return () => {
      window.removeEventListener('storage', loadRequests)
    }
  }, [])

  // Accept or reject a request
  const updateStatus = (
    id: number,
    status: 'Accepted' | 'Rejected',
  ) => {
    const savedRequests = localStorage.getItem('connectionRequests')

    const existingRequests: ReceivedRequest[] = savedRequests
      ? JSON.parse(savedRequests)
      : []

    const updatedRequests = existingRequests.map((request) =>
      request.id === id && request.status === 'Pending'
        ? { ...request, status }
        : request,
    )

    localStorage.setItem(
      'connectionRequests',
      JSON.stringify(updatedRequests),
    )

    setRequests(updatedRequests)
  }

  const pendingCount = requests.filter(
    (request) => request.status === 'Pending',
  ).length

  const acceptedCount = requests.filter(
    (request) => request.status === 'Accepted',
  ).length

  const rejectedCount = requests.filter(
    (request) => request.status === 'Rejected',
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
        <p className="font-semibold tracking-wide text-blue-600">
          COLLEGE–HR CONNECTION
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Received Requests
        </h1>

        <p className="mt-2 text-slate-500">
          Manage connection requests received from organizations.
        </p>

        {/* Summary Cards */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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
        </div>

        {/* Request History */}
        <div className="mt-8 overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b p-6 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold text-slate-800">
              Request History
            </h2>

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

                        <p className="mt-1 text-xs text-slate-400">
                          To: {request.collegeName}
                        </p>
                      </td>

                      <td className="max-w-xs p-4 text-sm text-slate-600">
                        {request.message || 'No message provided'}
                      </td>

                      <td className="p-4 text-sm text-slate-600">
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
                              onClick={() =>
                                updateStatus(request.id, 'Accepted')
                              }
                              className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700"
                            >
                              Accept
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                updateStatus(request.id, 'Rejected')
                              }
                              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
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
      </div>
    </div>
  )
}

export default ReceivedRequests
