
import { useEffect, useState } from 'react'

interface ReceivedRequest {
  id: number
  organizationName: string
  organizationType: string
  location: string
  message: string
  status: 'Pending' | 'Accepted' | 'Rejected'
  requestDate: string
}

const sampleRequests: ReceivedRequest[] = [
  {
    id: 1,
    organizationName: 'ABC Technologies',
    organizationType: 'Company',
    location: 'Hyderabad, Telangana',
    message: 'We would like to connect with your college for recruitment opportunities.',
    status: 'Pending',
    requestDate: new Date().toLocaleDateString(),
  },
  {
    id: 2,
    organizationName: 'XYZ Training Institute',
    organizationType: 'Training Partner',
    location: 'Warangal, Telangana',
    message: 'Interested in collaborating on student training programs.',
    status: 'Pending',
    requestDate: new Date().toLocaleDateString(),
  },
]

function ReceivedRequests() {
  const [requests, setRequests] = useState<ReceivedRequest[]>([])

  useEffect(() => {
    const savedRequests = localStorage.getItem('receivedConnectionRequests')

    if (savedRequests) {
      setRequests(JSON.parse(savedRequests))
    } else {
      setRequests(sampleRequests)
      localStorage.setItem(
        'receivedConnectionRequests',
        JSON.stringify(sampleRequests),
      )
    }
  }, [])

  const updateStatus = (
    id: number,
    status: 'Accepted' | 'Rejected',
  ) => {
    const updatedRequests = requests.map((request) =>
      request.id === id ? { ...request, status } : request,
    )

    setRequests(updatedRequests)
    localStorage.setItem(
      'receivedConnectionRequests',
      JSON.stringify(updatedRequests),
    )
  }

  const pendingCount = requests.filter(
    (request) => request.status === 'Pending',
  ).length

  return (
    <div className="min-h-screen bg-slate-50 p-8">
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

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-slate-500">Total Requests</p>
            <h2 className="mt-2 text-3xl font-bold">{requests.length}</h2>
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
              {requests.filter((request) => request.status === 'Accepted').length}
            </h2>
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="border-b p-6">
            <h2 className="text-xl font-bold text-slate-800">
              Request History
            </h2>
          </div>

          {requests.length === 0 ? (
            <p className="p-8 text-center text-slate-500">
              No received requests found.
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
                  {requests.map((request) => (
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
                        {request.message}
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
                              onClick={() => updateStatus(request.id, 'Accepted')}
                              className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700"
                            >
                              Accept
                            </button>

                            <button
                              onClick={() => updateStatus(request.id, 'Rejected')}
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
