
import { useEffect, useState } from 'react'

interface ConnectionRequest {
  id: number
  collegeName: string
  collegeLocation: string
  message: string
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled'
  requestDate: string
}

function SentRequests() {
  const [requests, setRequests] = useState<ConnectionRequest[]>([])

  useEffect(() => {
    const savedRequests = localStorage.getItem('connectionRequests')

    if (savedRequests) {
      setRequests(JSON.parse(savedRequests) as ConnectionRequest[])
    }
  }, [])

  const handleCancel = (id: number) => {
    const updatedRequests = requests.map((request) =>
      request.id === id
        ? { ...request, status: 'Cancelled' as const }
        : request,
    )

    setRequests(updatedRequests)
    localStorage.setItem(
      'connectionRequests',
      JSON.stringify(updatedRequests),
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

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

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Requests</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              {requests.length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Pending</p>
            <h2 className="mt-2 text-2xl font-bold text-yellow-600">
              {requests.filter((r) => r.status === 'Pending').length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Accepted</p>
            <h2 className="mt-2 text-2xl font-bold text-green-600">
              {requests.filter((r) => r.status === 'Accepted').length}
            </h2>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b p-5">
            <h2 className="text-lg font-bold text-slate-800">
              Request History
            </h2>
          </div>

          {requests.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No sent requests found.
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
                  {requests.map((request) => (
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
                        {request.message || 'No message'}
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
                        {request.status === 'Pending' && (
                          <button
                            onClick={() => handleCancel(request.id)}
                            className="font-semibold text-red-600 hover:text-red-800"
                          >
                            Cancel
                          </button>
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
