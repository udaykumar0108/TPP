import { useState } from 'react'
import {
  formatConnectionStatus,
  formatTimestamp,
  splitCsvValues,
  type ConnectionRecord,
  type ConnectionStatus,
  type OrganizationCollege,
  type OrganizationCompany,
} from '../../services/connectionsApi'

const STATUS_BADGE_STYLES: Record<ConnectionStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-800 border border-amber-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-800 border border-rose-200',
  CANCELLED: 'bg-slate-100 text-slate-700 border border-slate-300',
  INACTIVE: 'bg-zinc-100 text-zinc-700 border border-zinc-300',
}

export function ConnectionStatusBadge({
  status,
}: {
  status: ConnectionStatus | null | undefined
}) {
  if (!status) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
        Not Connected
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[status]}`}
    >
      {formatConnectionStatus(status)}
    </span>
  )
}

export function CollegeDetailsModal({
  college,
  onClose,
  onSendRequest,
  busy = false,
}: {
  college: OrganizationCollege
  onClose: () => void
  onSendRequest?: (college: OrganizationCollege) => void
  busy?: boolean
}) {
  const departments = splitCsvValues(college.departments)
  const years = splitCsvValues(college.graduationYears)
  const blocked =
    college.connectionStatus === 'PENDING' || college.connectionStatus === 'ACCEPTED'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="college-org-detail-title"
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close college details"
          className="absolute right-4 top-4 rounded-lg px-2.5 py-1 text-xl font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          ×
        </button>

        <div className="flex flex-wrap items-center gap-2 pr-8">
          <h2 id="college-org-detail-title" className="text-xl font-bold text-slate-900">
            {college.collegeName}
          </h2>
          <ConnectionStatusBadge status={college.connectionStatus} />
        </div>

        <p className="mt-1 text-sm text-slate-500">
          {[college.collegeType, college.university].filter(Boolean).join(' · ') || 'Verified College'}
        </p>

        <dl className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-slate-600">Location</dt>
            <dd className="mt-0.5 text-slate-900">
              {[college.city, college.state].filter(Boolean).join(', ') || 'Not specified'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">College Code</dt>
            <dd className="mt-0.5 text-slate-900">{college.collegeCode || '—'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Placement Contact</dt>
            <dd className="mt-0.5 text-slate-900">{college.placementContact || '—'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Placement Email</dt>
            <dd className="mt-0.5 text-slate-900">
              {college.placementEmail || college.institutionEmail || '—'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Placement Phone</dt>
            <dd className="mt-0.5 text-slate-900">{college.placementPhone || '—'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Website</dt>
            <dd className="mt-0.5 text-slate-900">
              {college.website ? (
                <a
                  href={college.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-700 underline"
                >
                  {college.website}
                </a>
              ) : (
                '—'
              )}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold text-slate-600">Departments</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {departments.length > 0 ? (
                departments.map((item) => (
                  <span
                    key={item}
                    className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800"
                  >
                    {item}
                  </span>
                ))
              ) : (
                <span className="text-slate-600">Not listed</span>
              )}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold text-slate-600">Graduation Years</dt>
            <dd className="mt-0.5 text-slate-900">
              {years.length > 0 ? years.join(', ') : 'Not listed'}
            </dd>
          </div>
          {college.address && (
            <div className="sm:col-span-2">
              <dt className="font-semibold text-slate-600">Address</dt>
              <dd className="mt-0.5 text-slate-900">{college.address}</dd>
            </div>
          )}
        </dl>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          {onSendRequest && (
            <button
              type="button"
              disabled={blocked || busy}
              onClick={() => onSendRequest(college)}
              className="rounded-lg bg-blue-950 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {college.connectionStatus === 'ACCEPTED'
                ? 'Already Connected'
                : college.connectionStatus === 'PENDING'
                  ? 'Request Pending'
                  : 'Send Connection Request'}
            </button>
          )}
        </div>
      </section>
    </div>
  )
}

export function CompanyDetailsModal({
  company,
  onClose,
}: {
  company: OrganizationCompany
  onClose: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="company-org-detail-title"
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close company details"
          className="absolute right-4 top-4 rounded-lg px-2.5 py-1 text-xl font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          ×
        </button>

        <div className="flex flex-wrap items-center gap-2 pr-8">
          <h2 id="company-org-detail-title" className="text-xl font-bold text-slate-900">
            {company.companyName}
          </h2>
          <ConnectionStatusBadge status={company.connectionStatus} />
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {company.industry} · {company.status}
        </p>

        <dl className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-slate-600">Headquarters</dt>
            <dd className="mt-0.5 text-slate-900">{company.headquarters}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Country</dt>
            <dd className="mt-0.5 text-slate-900">{company.country}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Company Size</dt>
            <dd className="mt-0.5 text-slate-900">{company.companySize || '—'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Recruitment Email</dt>
            <dd className="mt-0.5 text-slate-900">{company.recruitmentEmail}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold text-slate-600">Website</dt>
            <dd className="mt-0.5 text-slate-900">
              <a
                href={company.website}
                target="_blank"
                rel="noreferrer"
                className="text-blue-700 underline"
              >
                {company.website}
              </a>
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </section>
    </div>
  )
}

export function SendConnectionModal({
  college,
  submitting,
  error,
  onClose,
  onSubmit,
}: {
  college: OrganizationCollege
  submitting: boolean
  error: string
  onClose: () => void
  onSubmit: (message: string) => void
}) {
  const [message, setMessage] = useState('')

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onClick={submitting ? undefined : onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="send-connection-title"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="send-connection-title" className="text-xl font-bold text-slate-900">
          Send Connection Request
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Target college: <strong className="text-slate-900">{college.collegeName}</strong>
          {college.city || college.state
            ? ` (${[college.city, college.state].filter(Boolean).join(', ')})`
            : ''}
        </p>

        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit(message)
          }}
        >
          <label className="block text-sm font-semibold text-slate-700">
            Connection message (optional)
            <textarea
              rows={4}
              maxLength={2000}
              value={message}
              disabled={submitting}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Introduce your company, hiring roles, or preferred campus recruitment timeline..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-950 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Confirm & Send Request'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export function ConnectionDetailsModal({
  connection,
  viewerRole,
  busy,
  onClose,
  onAccept,
  onReject,
  onCancel,
  onDeactivate,
}: {
  connection: ConnectionRecord
  viewerRole: 'HR' | 'TPO'
  busy: boolean
  onClose: () => void
  onAccept?: (connection: ConnectionRecord) => void
  onReject?: (connection: ConnectionRecord) => void
  onCancel?: (connection: ConnectionRecord) => void
  onDeactivate?: (connection: ConnectionRecord) => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="connection-detail-title"
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close connection details"
          className="absolute right-4 top-4 rounded-lg px-2.5 py-1 text-xl font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          ×
        </button>

        <div className="flex flex-wrap items-center gap-3 pr-8">
          <h2 id="connection-detail-title" className="text-xl font-bold text-slate-900">
            Connection Details #{connection.id}
          </h2>
          <ConnectionStatusBadge status={connection.status} />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Company</p>
            <p className="mt-1 font-bold text-slate-900">{connection.companyName}</p>
            <p className="text-slate-600">{connection.companyIndustry}</p>
            <p className="mt-2 text-slate-700">
              HQ: {connection.companyHeadquarters}, {connection.companyCountry}
            </p>
            <p className="text-slate-700">Email: {connection.companyRecruitmentEmail}</p>
            <p className="text-slate-700">
              Website:{' '}
              <a
                href={connection.companyWebsite}
                target="_blank"
                rel="noreferrer"
                className="text-blue-700 underline"
              >
                {connection.companyWebsite}
              </a>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">College</p>
            <p className="mt-1 font-bold text-slate-900">{connection.collegeName}</p>
            <p className="text-slate-600">
              {[connection.collegeCity, connection.collegeState].filter(Boolean).join(', ') ||
                'Location not specified'}
            </p>
            <p className="mt-2 text-slate-700">
              Placement Contact: {connection.collegePlacementContact || '—'}
            </p>
            <p className="text-slate-700">
              Placement Email: {connection.collegePlacementEmail || '—'}
            </p>
            <p className="text-slate-700">
              Placement Phone: {connection.collegePlacementPhone || '—'}
            </p>
          </div>
        </div>

        <dl className="mt-4 grid gap-3 rounded-xl border border-slate-200 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-slate-600">Initiated By</dt>
            <dd className="mt-0.5 text-slate-900">
              {connection.initiatedByName || `User #${connection.initiatedByUserId}`}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Requested At</dt>
            <dd className="mt-0.5 text-slate-900">{formatTimestamp(connection.requestedAt)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Decision Actor</dt>
            <dd className="mt-0.5 text-slate-900">
              {connection.decisionByName ||
                (connection.decisionByUserId ? `User #${connection.decisionByUserId}` : '—')}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-600">Decided / Cancelled At</dt>
            <dd className="mt-0.5 text-slate-900">
              {connection.cancelledAt
                ? formatTimestamp(connection.cancelledAt)
                : formatTimestamp(connection.decidedAt)}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold text-slate-600">Request Message</dt>
            <dd className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-slate-800">
              {connection.message || 'No message provided.'}
            </dd>
          </div>
          {connection.decisionNotes && (
            <div className="sm:col-span-2">
              <dt className="font-semibold text-slate-600">Decision Note</dt>
              <dd className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-slate-800">
                {connection.decisionNotes}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>

          {viewerRole === 'TPO' && connection.status === 'PENDING' && onAccept && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAccept(connection)}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              Accept Request
            </button>
          )}
          {viewerRole === 'TPO' && connection.status === 'PENDING' && onReject && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onReject(connection)}
              className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
            >
              Reject Request
            </button>
          )}
          {viewerRole === 'HR' && connection.status === 'PENDING' && onCancel && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onCancel(connection)}
              className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
            >
              Cancel Request
            </button>
          )}
          {connection.status === 'ACCEPTED' && onDeactivate && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onDeactivate(connection)}
              className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-50"
            >
              Mark Inactive
            </button>
          )}
        </div>
      </section>
    </div>
  )
}

export type ConfirmActionType = 'accept' | 'reject' | 'cancel' | 'deactivate'

export function ConfirmConnectionActionModal({
  action,
  targetName,
  submitting,
  error,
  onClose,
  onConfirm,
}: {
  action: ConfirmActionType
  targetName: string
  submitting: boolean
  error: string
  onClose: () => void
  onConfirm: (note: string) => void
}) {
  const [note, setNote] = useState('')
  const showNote = action !== 'cancel'

  const copy: Record<
    ConfirmActionType,
    { title: string; body: string; cta: string; buttonClass: string }
  > = {
    accept: {
      title: 'Accept Connection Request',
      body: `Accept the connection request from ${targetName}? Both organizations will appear as connected.`,
      cta: 'Confirm Accept',
      buttonClass: 'bg-emerald-700 hover:bg-emerald-800',
    },
    reject: {
      title: 'Reject Connection Request',
      body: `Reject the connection request from ${targetName}? You can optionally include a note.`,
      cta: 'Confirm Reject',
      buttonClass: 'bg-rose-700 hover:bg-rose-800',
    },
    cancel: {
      title: 'Cancel Pending Request',
      body: `Cancel your pending connection request to ${targetName}?`,
      cta: 'Confirm Cancel',
      buttonClass: 'bg-rose-700 hover:bg-rose-800',
    },
    deactivate: {
      title: 'Mark Connection Inactive',
      body: `Mark the connection with ${targetName} as inactive?`,
      cta: 'Confirm Inactive',
      buttonClass: 'bg-slate-800 hover:bg-slate-900',
    },
  }

  const current = copy[action]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onClick={submitting ? undefined : onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-action-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="confirm-action-title" className="text-lg font-bold text-slate-900">
          {current.title}
        </h2>
        <p className="mt-2 text-sm text-slate-600">{current.body}</p>

        {showNote && (
          <label className="mt-4 block text-sm font-semibold text-slate-700">
            Optional note
            <textarea
              rows={3}
              maxLength={2000}
              disabled={submitting}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add an optional note..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
            />
          </label>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Back
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => onConfirm(note)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${current.buttonClass}`}
          >
            {submitting ? 'Processing...' : current.cta}
          </button>
        </div>
      </section>
    </div>
  )
}
