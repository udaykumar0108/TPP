import { useCallback, useEffect, useState } from 'react'
import AdminSettings from './AdminSettings.jsx'
import { Workspace } from '../../components/layouts/Workspace'
import { Link, useLocation } from 'react-router-dom'

import {
  LayoutDashboard,
  GraduationCap,
  Building2,
  BriefcaseBusiness,
  Users,
  FileBarChart,
  Settings,
  X,
  RefreshCw,
  Clock,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
  XCircle,
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Mail,
  Phone,
  FileText,
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'
import {
  getDashboardStats,
  getTPORequests,
  getHRRequests,
  approveUser,
  rejectUser,
  getColleges,
  getCollegeDetails,
  approveCollege,
  rejectCollege,
  requestCollegeCorrections,
  getStudents,
  getStudentDetails,
  updateStudentStatus,
} from '../../services/adminService'

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'TPO Management', icon: GraduationCap },
  { label: 'College Management', icon: Building2 },
  { label: 'HR Management', icon: BriefcaseBusiness },
  { label: 'Student Management', icon: Users },
  { label: 'User Management', icon: ShieldCheck },
  { label: 'Reports', icon: FileBarChart },
  { label: 'Settings', icon: Settings },
]

const destinations = navigation.map(({ label, icon }, i) => ({
  name: label,
  icon,
  path:
    '/admin/dashboard' +
    (i ? '/' + label.toLowerCase().replaceAll(' ', '-') : ''),
}))

const statCards = [
  { label: 'Total Users', key: 'total_users', icon: Users, color: 'blue' },
  {
    label: 'Total Colleges',
    key: 'total_colleges',
    icon: Building2,
    color: 'purple',
  },
  {
    label: 'TPO Accounts',
    key: 'total_tpos',
    icon: GraduationCap,
    color: 'indigo',
  },
  {
    label: 'HR Accounts',
    key: 'total_hrs',
    icon: BriefcaseBusiness,
    color: 'orange',
  },
  {
    label: 'Student Accounts',
    key: 'total_students',
    icon: Users,
    color: 'green',
  },
  {
    label: 'Active Users',
    key: 'active_users',
    icon: ShieldCheck,
    color: 'emerald',
  },
]

const statusStyles = {
  PENDING_APPROVAL: 'bg-amber-50 text-amber-700',
  APPROVED: 'bg-green-50 text-green-700',
  REJECTED: 'bg-red-50 text-red-700',
  CORRECTIONS_REQUIRED: 'bg-orange-50 text-orange-700',
  DISABLED: 'bg-slate-100 text-slate-600',
  PENDING_EMAIL: 'bg-amber-50 text-amber-700',
  PENDING_VERIFICATION: 'bg-amber-50 text-amber-700',
  ACTIVE: 'bg-green-50 text-green-700',
  SUSPENDED: 'bg-orange-50 text-orange-700',
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
        statusStyles[status] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {(status || 'UNKNOWN').replaceAll('_', ' ')}
    </span>
  )
}

function AdminDashboard() {
  const { user, logout } = useAuth()

  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [approvalLoading, setApprovalLoading] = useState(false)
  const [busyUserId, setBusyUserId] = useState(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const { pathname } = useLocation()
  const activePage =
    destinations.find((item) => item.path === pathname)?.name ?? 'Dashboard'

  const [requests, setRequests] = useState([])

  // College management state
  const [colleges, setColleges] = useState([])
  const [collegeLoading, setCollegeLoading] = useState(false)
  const [collegeSearch, setCollegeSearch] = useState('')
  const [collegeStatus, setCollegeStatus] = useState('')
  const [collegePage, setCollegePage] = useState(1)
  const [collegePagination, setCollegePagination] = useState({
    total: 0,
    total_pages: 1,
    limit: 10,
  })

  const [selectedCollege, setSelectedCollege] = useState(null)
  const [collegeDetailLoading, setCollegeDetailLoading] = useState(false)
  const [collegeActionLoading, setCollegeActionLoading] = useState(false)

  const [decisionModal, setDecisionModal] = useState({
    open: false,
    type: '',
    collegeId: null,
  })
  const [decisionNotes, setDecisionNotes] = useState('')
  // Student management state
  const [students, setStudents] = useState([])
  const [studentLoading, setStudentLoading] = useState(false)
  const [studentSearch, setStudentSearch] = useState('')
  const [studentStatus, setStudentStatus] = useState('')
  const [studentPage, setStudentPage] = useState(1)

  const [studentPagination, setStudentPagination] = useState({
    total: 0,
    total_pages: 1,
    limit: 10,
  })

  const [selectedStudent, setSelectedStudent] = useState(null)
  const [studentDetailLoading, setStudentDetailLoading] = useState(false)
  const [studentActionLoading, setStudentActionLoading] = useState(false)

  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    orange: 'bg-orange-50 text-orange-600',
    green: 'bg-green-50 text-green-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  }

  const loadStats = useCallback(async () => {
    setLoading(true)

    try {
      const data = await getDashboardStats()
      setStats(data)
      setError('')
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to load dashboard statistics.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  const loadApprovals = useCallback(async (page) => {
    setApprovalLoading(true)
    setError('')
    setRequests([])

    try {
      const data =
        page === 'TPO Management'
          ? await getTPORequests()
          : await getHRRequests()

      setRequests(data.requests || [])
    } catch (err) {
      setError(err.response?.data?.detail || `Unable to load ${page} requests.`)
    } finally {
      setApprovalLoading(false)
    }
  }, [])

  const loadColleges = useCallback(async () => {
    setCollegeLoading(true)
    setError('')

    try {
      const data = await getColleges({
        search: collegeSearch.trim() || undefined,
        college_status: collegeStatus || undefined,
        page: collegePage,
        limit: 10,
      })

      setColleges(data.colleges || [])
      setCollegePagination({
        total: data.total || 0,
        total_pages: data.total_pages || 1,
        limit: data.limit || 10,
      })
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to load colleges.')
    } finally {
      setCollegeLoading(false)
    }
  }, [collegePage, collegeStatus, collegeSearch])

  const openCollegeDetails = async (collegeId) => {
    setSelectedCollege(null)
    setCollegeDetailLoading(true)
    setError('')

    try {
      const data = await getCollegeDetails(collegeId)
      setSelectedCollege(data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to load college details.')
    } finally {
      setCollegeDetailLoading(false)
    }
  }
  // Load students
  const loadStudents = useCallback(async () => {
    setStudentLoading(true)
    setError('')

    try {
      const data = await getStudents({
        search: studentSearch.trim() || undefined,
        account_status: studentStatus || undefined,
        page: studentPage,
        limit: 10,
      })

      setStudents(data.students || [])
      setStudentPagination({
        total: data.total || 0,
        total_pages: data.total_pages || 1,
        limit: data.limit || 10,
      })
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to load students.')
    } finally {
      setStudentLoading(false)
    }
  }, [studentPage, studentStatus, studentSearch])

  // Open student details
  const openStudentDetails = async (studentId) => {
    setSelectedStudent(null)
    setStudentDetailLoading(true)
    setError('')

    try {
      const data = await getStudentDetails(studentId)
      setSelectedStudent(data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to load student details.')
    } finally {
      setStudentDetailLoading(false)
    }
  }

  // Update student account status
  const handleStudentStatusChange = async (studentId, accountStatus) => {
    const confirmed = window.confirm(
      `Set ${selectedStudent.full_name}’s account status to ${accountStatus.toLowerCase()}?`,
    )

    if (!confirmed) return

    setStudentActionLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await updateStudentStatus(studentId, accountStatus)

      setSuccess(response.message || 'Student status updated successfully.')

      await loadStudents()

      if (selectedStudent?.id === studentId) {
        await openStudentDetails(studentId)
      }

      await loadStats()
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to update student status.')
    } finally {
      setStudentActionLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(loadStats, 0)
    return () => clearTimeout(timer)
  }, [loadStats])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (activePage === 'TPO Management' || activePage === 'HR Management')
        loadApprovals(activePage)
      if (activePage === 'College Management') loadColleges()
      if (activePage === 'Student Management') loadStudents()
    }, 150)
    return () => clearTimeout(timer)
  }, [activePage, loadApprovals, loadColleges, loadStudents])

  const handleUserAction = async (userId, action) => {
    if (action === 'reject') {
      const confirmed = window.confirm(
        'Are you sure you want to reject this account?',
      )

      if (!confirmed) return
    }

    setBusyUserId(userId)
    setError('')
    setSuccess('')

    try {
      const response =
        action === 'approve'
          ? await approveUser(userId)
          : await rejectUser(userId)

      setSuccess(
        response.message ||
          `Account ${action === 'approve' ? 'approved' : 'rejected'} successfully.`,
      )

      await Promise.all([loadApprovals(activePage), loadStats()])
    } catch (err) {
      setError(
        err.response?.data?.detail || `Unable to ${action} this account.`,
      )
    } finally {
      setBusyUserId(null)
    }
  }

  const handleCollegeApprove = async (collegeId) => {
    const confirmed = window.confirm(
      'Are you sure you want to approve this college?',
    )

    if (!confirmed) return

    setCollegeActionLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await approveCollege(collegeId)

      setSuccess(response.message || 'College approved successfully.')

      await Promise.all([loadColleges(), loadStats()])

      if (selectedCollege?.id === collegeId) {
        await openCollegeDetails(collegeId)
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to approve this college.')
    } finally {
      setCollegeActionLoading(false)
    }
  }

  const openDecisionModal = (type, collegeId) => {
    setDecisionNotes('')
    setDecisionModal({
      open: true,
      type,
      collegeId,
    })
  }

  const submitCollegeDecision = async () => {
    if (decisionNotes.trim().length < 5) {
      setError('Please enter at least 5 characters.')
      return
    }

    const { type, collegeId } = decisionModal

    setCollegeActionLoading(true)
    setError('')
    setSuccess('')

    try {
      let response

      if (type === 'reject') {
        response = await rejectCollege(collegeId, decisionNotes.trim())
      } else {
        response = await requestCollegeCorrections(
          collegeId,
          decisionNotes.trim(),
        )
      }

      setSuccess(
        response.message ||
          (type === 'reject'
            ? 'College rejected successfully.'
            : 'Correction request sent successfully.'),
      )

      setDecisionModal({
        open: false,
        type: '',
        collegeId: null,
      })
      setDecisionNotes('')

      await Promise.all([loadColleges(), loadStats()])

      if (selectedCollege?.id === collegeId) {
        await openCollegeDetails(collegeId)
      }
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to process the college decision.',
      )
    } finally {
      setCollegeActionLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
    } finally {
      window.location.href = '/'
    }
  }

  const pendingItems = [
    {
      label: 'Pending TPO Approvals',
      value: stats?.pending_tpos,
      icon: GraduationCap,
    },
    {
      label: 'Pending HR Approvals',
      value: stats?.pending_hrs,
      icon: BriefcaseBusiness,
    },
    {
      label: 'Pending Student Approvals',
      value: stats?.pending_students,
      icon: Users,
    },
    {
      label: 'Pending College Approvals',
      value: stats?.pending_colleges,
      icon: Building2,
    },
  ]

  const renderApprovalCard = (item) => {
    const account = item.user
    const isTPO = activePage === 'TPO Management'

    const organization = isTPO ? item.college : item.company

    const organizationName = isTPO
      ? organization?.college_name
      : organization?.company_name

    const organizationStatus = organization?.status

    const canApprove = isTPO
      ? ['APPROVED', 'PENDING_APPROVAL', 'CORRECTIONS_REQUIRED'].includes(
          organizationStatus,
        )
      : organizationStatus === 'APPROVED'

    return (
      <div
        key={account.id}
        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-bold text-lg text-slate-900">
              {account.full_name}
            </h3>

            <p className="text-sm text-slate-500 mt-1 break-all">
              {account.email}
            </p>

            <div className="mt-4 space-y-2 text-sm text-slate-600">
              <p>
                <strong>{isTPO ? 'College:' : 'Company:'}</strong>{' '}
                {organizationName || 'Not available'}
              </p>

              <p>
                <strong>Designation:</strong>{' '}
                {item.designation || 'Not provided'}
              </p>

              {isTPO && (
                <>
                  <p>
                    <strong>Location:</strong>{' '}
                    {[organization?.city, organization?.state]
                      .filter(Boolean)
                      .join(', ') || 'Not provided'}
                  </p>

                  <p>
                    <strong>College code:</strong>{' '}
                    {organization?.college_code || 'Not provided'}
                  </p>
                </>
              )}

              {!isTPO && (
                <>
                  <p>
                    <strong>Industry:</strong>{' '}
                    {organization?.industry || 'Not provided'}
                  </p>

                  <p>
                    <strong>Recruitment email:</strong>{' '}
                    {item.recruitment_email || 'Not provided'}
                  </p>
                </>
              )}

              <p>
                <strong>Organization status:</strong>{' '}
                <span className="font-semibold">
                  {organizationStatus || 'Unknown'}
                </span>
              </p>

              <p>
                <strong>Account status:</strong>{' '}
                <span className="text-amber-600 font-semibold">
                  {account.account_status}
                </span>
              </p>
            </div>
          </div>

          <div className="flex sm:flex-col gap-2 shrink-0">
            <button
              onClick={() => handleUserAction(account.id, 'approve')}
              disabled={!canApprove || busyUserId === account.id}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle size={16} />
              {busyUserId === account.id ? 'Processing...' : 'Approve'}
            </button>

            <button
              onClick={() => handleUserAction(account.id, 'reject')}
              disabled={busyUserId === account.id}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-sm font-medium hover:bg-red-100 disabled:opacity-50"
            >
              <XCircle size={16} />
              Reject
            </button>
          </div>
        </div>

        {!canApprove && (
          <p className="mt-4 text-sm text-amber-700 bg-amber-50 rounded-lg p-3">
            {isTPO
              ? 'This college is not eligible for TPO approval.'
              : 'Approve the company first before approving this HR account.'}
          </p>
        )}
      </div>
    )
  }

  const renderCollegeCard = (college) => {
    const canReview = ['PENDING_APPROVAL', 'CORRECTIONS_REQUIRED'].includes(
      college.status,
    )

    return (
      <div
        key={college.id}
        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-lg font-bold text-slate-900">
                {college.college_name}
              </h3>
              <StatusBadge status={college.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 mt-4 text-sm text-slate-600">
              <p>
                <strong>College code:</strong>{' '}
                {college.college_code || 'Not provided'}
              </p>
              <p>
                <strong>University:</strong>{' '}
                {college.university_name || 'Not provided'}
              </p>
              <p>
                <strong>Type:</strong> {college.college_type || 'Not provided'}
              </p>
              <p className="flex items-center gap-1">
                <MapPin size={15} />
                {[college.city, college.state].filter(Boolean).join(', ') ||
                  'Not provided'}
              </p>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="text-sm font-semibold text-slate-700 mb-2">
                TPO Contacts ({college.tpo_contacts?.length || 0})
              </p>

              {college.tpo_contacts?.length ? (
                <div className="space-y-1">
                  {college.tpo_contacts.map((contact) => (
                    <p key={contact.id} className="text-sm text-slate-600">
                      {contact.full_name} — {contact.email}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  No TPO contacts available.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => openCollegeDetails(college.id)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
            >
              <Eye size={16} />
              View Details
            </button>

            {canReview && (
              <>
                <button
                  onClick={() => handleCollegeApprove(college.id)}
                  disabled={collegeActionLoading}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  <CheckCircle size={16} />
                  Approve
                </button>

                <button
                  onClick={() => openDecisionModal('corrections', college.id)}
                  disabled={collegeActionLoading}
                  className="px-4 py-2.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-sm font-medium hover:bg-orange-100 disabled:opacity-50"
                >
                  Request Corrections
                </button>

                <button
                  onClick={() => openDecisionModal('reject', college.id)}
                  disabled={collegeActionLoading}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-sm font-medium hover:bg-red-100 disabled:opacity-50"
                >
                  <XCircle size={16} />
                  Reject
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <Workspace
      role="PlatformAdmin"
      name={user?.full_name || 'Admin'}
      signOut={handleLogout}
      destinations={destinations}
    >
      <main className="min-w-0">
        <header className="flex items-center justify-between gap-3 mb-5">
          <h2 className="desk-heading">{activePage}</h2>
          <button
            onClick={() => {
              loadStats()
              if (activePage === 'Student Management') loadStudents()

              if (
                activePage === 'TPO Management' ||
                activePage === 'HR Management'
              ) {
                loadApprovals(activePage)
              }

              if (activePage === 'College Management') {
                loadColleges()
              }
            }}
            disabled={loading || approvalLoading || collegeLoading}
            className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={
                loading || approvalLoading || collegeLoading
                  ? 'animate-spin'
                  : ''
              }
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>

        <div className="max-w-7xl mx-auto" key={activePage}>
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-3">
              <AlertCircle size={20} />
              <span>{error}</span>
              <button onClick={() => setError('')} className="ml-auto">
                <X size={18} />
              </button>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-700 flex items-center gap-3">
              <CheckCircle size={20} />
              <span>{success}</span>
              <button onClick={() => setSuccess('')} className="ml-auto">
                <X size={18} />
              </button>
            </div>
          )}

          {activePage === 'Dashboard' || activePage === 'Reports' ? (
            <>
              <div className="mb-8">
                <h3 className="text-lg font-bold text-slate-800 mb-4">
                  Platform Overview
                </h3>

                <div className="desk-metrics grid gap-4">
                  {statCards.map((item) => {
                    const Icon = item.icon

                    return (
                      <div
                        key={item.key}
                        className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-slate-500">
                              {item.label}
                            </p>

                            <h3 className="text-3xl font-bold text-slate-900 mt-3">
                              {loading ? '...' : (stats?.[item.key] ?? 0)}
                            </h3>
                          </div>

                          <div
                            className={`p-4 rounded-xl ${colorClasses[item.color]}`}
                          >
                            <Icon size={25} />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                    <Clock size={22} />
                  </div>

                  <div>
                    <h3 className="font-bold text-lg text-slate-900">
                      Pending Approvals
                    </h3>
                    <p className="text-sm text-slate-500">
                      Accounts and colleges awaiting review
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {pendingItems.map((item) => {
                    const Icon = item.icon

                    return (
                      <div
                        key={item.label}
                        className="border border-slate-200 rounded-xl p-4 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-3 bg-slate-100 text-slate-600 rounded-lg">
                            <Icon size={20} />
                          </div>

                          <span className="text-sm font-medium text-slate-700">
                            {item.label}
                          </span>
                        </div>

                        <span className="text-xl font-bold text-slate-900">
                          {loading ? '...' : (item.value ?? 0)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-6">
                <div className="bg-white rounded-2xl p-5 border border-slate-200">
                  <p className="text-sm text-slate-500">Rejected Accounts</p>
                  <p className="text-3xl font-bold text-red-600 mt-2">
                    {loading ? '...' : (stats?.rejected_users ?? 0)}
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200">
                  <p className="text-sm text-slate-500">Disabled Accounts</p>
                  <p className="text-3xl font-bold text-slate-600 mt-2">
                    {loading ? '...' : (stats?.disabled_users ?? 0)}
                  </p>
                </div>
              </div>
            </>
          ) : activePage === 'TPO Management' ||
            activePage === 'HR Management' ? (
            <>
              <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">
                    {activePage === 'TPO Management'
                      ? 'TPO Approval Requests'
                      : 'HR Approval Requests'}
                  </h1>

                  <p className="text-sm text-slate-500 mt-1">
                    Review registrations and approve or reject accounts.
                  </p>
                </div>

                <span className="px-4 py-2 rounded-lg bg-amber-50 text-amber-700 text-sm font-semibold">
                  {requests.length} Pending Requests
                </span>
              </div>

              {approvalLoading ? (
                <div className="bg-white rounded-2xl p-10 text-center text-slate-500">
                  <RefreshCw className="animate-spin mx-auto mb-3" size={25} />
                  Loading approval requests...
                </div>
              ) : requests.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                  <CheckCircle
                    size={42}
                    className="mx-auto text-green-500 mb-3"
                  />
                  <h3 className="font-bold text-lg text-slate-800">
                    No pending requests
                  </h3>
                  <p className="text-sm text-slate-500 mt-2">
                    There are currently no accounts awaiting approval.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map(renderApprovalCard)}
                </div>
              )}
            </>
          ) : activePage === 'College Management' ? (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900">
                  College Management
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Review college registrations and manage verification.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 relative">
                    <Search
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={collegeSearch}
                      onChange={(e) => {
                        setCollegeSearch(e.target.value)
                        setCollegePage(1)
                      }}
                      placeholder="Search college name, code, city or state..."
                      className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <select
                    value={collegeStatus}
                    onChange={(e) => {
                      setCollegeStatus(e.target.value)
                      setCollegePage(1)
                    }}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All College Statuses</option>
                    <option value="PENDING_APPROVAL">Pending Approval</option>
                    <option value="APPROVED">Approved</option>
                    <option value="CORRECTIONS_REQUIRED">
                      Corrections Required
                    </option>
                    <option value="REJECTED">Rejected</option>
                    <option value="DISABLED">Disabled</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-slate-600">
                  Total colleges: <strong>{collegePagination.total}</strong>
                </p>
                <p className="text-sm text-slate-500">
                  Page {collegePage} of {collegePagination.total_pages}
                </p>
              </div>

              {collegeLoading ? (
                <div className="bg-white rounded-2xl p-10 text-center text-slate-500">
                  <RefreshCw className="animate-spin mx-auto mb-3" size={25} />
                  Loading colleges...
                </div>
              ) : colleges.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                  <Building2
                    size={42}
                    className="mx-auto text-slate-300 mb-3"
                  />
                  <h3 className="font-bold text-lg text-slate-800">
                    No colleges found
                  </h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Try changing your search or status filter.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {colleges.map(renderCollegeCard)}
                </div>
              )}

              <div className="flex justify-between items-center mt-6">
                <button
                  onClick={() =>
                    setCollegePage((page) => Math.max(1, page - 1))
                  }
                  disabled={collegePage <= 1 || collegeLoading}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm disabled:opacity-40 hover:bg-white"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <button
                  onClick={() =>
                    setCollegePage((page) =>
                      Math.min(collegePagination.total_pages, page + 1),
                    )
                  }
                  disabled={
                    collegePage >= collegePagination.total_pages ||
                    collegeLoading
                  }
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm disabled:opacity-40 hover:bg-white"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </>
          ) : activePage === 'Student Management' ? (
            <section className="space-y-4">
              <input
                className="w-full rounded-full border px-4 py-2"
                aria-label="Search students"
                placeholder="Search students"
                type="search"
                value={studentSearch}
                onChange={(e) => {
                  setStudentPage(1)
                  setStudentSearch(e.target.value)
                }}
              />
              <select
                className="border rounded-xl py-2 px-4"
                value={studentStatus}
                aria-label="Filter by status"
                onChange={(e) => {
                  setStudentPage(1)
                  setStudentStatus(e.target.value)
                }}
              >
                <option value="">All statuses</option>
                {['ACTIVE', 'SUSPENDED', 'DISABLED'].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
              {studentLoading ? (
                <p role="status">Loading students…</p>
              ) : (
                <div className="desk-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Email</th>
                        <th>Status</th>
                        <th>Profile</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => (
                        <tr key={student.id}>
                          <td>{student.full_name}</td>
                          <td>{student.email}</td>
                          <td>{student.account_status}</td>
                          <td>
                            <button
                              onClick={() => openStudentDetails(student.id)}
                            >
                              View details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!students.length && (
                    <p className="p-4">No matching students.</p>
                  )}
                </div>
              )}
              <div className="flex gap-4">
                <button
                  disabled={studentPage <= 1}
                  onClick={() => setStudentPage(studentPage - 1)}
                >
                  Previous
                </button>
                <span>Page {studentPage}</span>
                <button
                  disabled={studentPage >= studentPagination.total_pages}
                  onClick={() => setStudentPage(studentPage + 1)}
                >
                  Next
                </button>
              </div>
              {studentDetailLoading && <p role="status">Loading profile…</p>}
              {selectedStudent && (
                <div className="rounded-xl border p-5">
                  <button
                    className="float-right"
                    onClick={() => setSelectedStudent(null)}
                  >
                    Close
                  </button>
                  <h3 className="font-bold">{selectedStudent.full_name}</h3>
                  <p>{selectedStudent.email}</p>
                  <p>{selectedStudent.phone}</p>
                  <p>{selectedStudent.account_status}</p>
                  <div className="flex flex-wrap gap-2 mt-4">
                    {['ACTIVE', 'SUSPENDED', 'DISABLED']
                      .filter(
                        (status) => status !== selectedStudent.account_status,
                      )
                      .map((status) => (
                        <button
                          className="rounded-xl border px-4 py-2"
                          disabled={studentActionLoading}
                          key={status}
                          onClick={() =>
                            handleStudentStatusChange(
                              selectedStudent.id,
                              status,
                            )
                          }
                        >
                          {status === 'ACTIVE'
                            ? 'Activate'
                            : status === 'SUSPENDED'
                              ? 'Suspend'
                              : 'Disable'}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </section>
          ) : activePage === 'Settings' ? (
            <AdminSettings user={user} onPasswordChanged={handleLogout} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {destinations.slice(1, 5).map(({ path, name, icon: Icon }) => (
                <Link
                  className="flex gap-3 rounded-xl border p-6 hover:bg-slate-50"
                  to={path}
                  key={path}
                >
                  <Icon />
                  {name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* College details modal */}
      {(selectedCollege || collegeDetailLoading) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-5 flex items-center justify-between z-10">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  College Details
                </h2>
                <p className="text-sm text-slate-500">
                  Registration and verification information
                </p>
              </div>
              <button
                onClick={() => setSelectedCollege(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            {collegeDetailLoading ? (
              <div className="p-12 text-center text-slate-500">
                <RefreshCw className="animate-spin mx-auto mb-3" size={26} />
                Loading college details...
              </div>
            ) : (
              selectedCollege && (
                <div className="p-5 md:p-7 space-y-7">
                  <section>
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                      <h3 className="text-xl font-bold text-slate-900">
                        {selectedCollege.college_name}
                      </h3>
                      <StatusBadge status={selectedCollege.status} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <p>
                        <strong>College code:</strong>{' '}
                        {selectedCollege.college_code || 'Not provided'}
                      </p>
                      <p>
                        <strong>College type:</strong>{' '}
                        {selectedCollege.college_type || 'Not provided'}
                      </p>
                      <p>
                        <strong>University:</strong>{' '}
                        {selectedCollege.university_name || 'Not provided'}
                      </p>
                      <p>
                        <strong>Website:</strong>{' '}
                        {selectedCollege.website || 'Not provided'}
                      </p>
                      <p>
                        <strong>City:</strong>{' '}
                        {selectedCollege.city || 'Not provided'}
                      </p>
                      <p>
                        <strong>State:</strong>{' '}
                        {selectedCollege.state || 'Not provided'}
                      </p>
                      <p>
                        <strong>Address:</strong>{' '}
                        {selectedCollege.address || 'Not provided'}
                      </p>
                      <p>
                        <strong>Placement email:</strong>{' '}
                        {selectedCollege.placement_office_email ||
                          'Not provided'}
                      </p>
                      <p>
                        <strong>Placement phone:</strong>{' '}
                        {selectedCollege.placement_office_phone ||
                          'Not provided'}
                      </p>
                      <p>
                        <strong>Registered:</strong>{' '}
                        {selectedCollege.created_at
                          ? new Date(
                              selectedCollege.created_at,
                            ).toLocaleString()
                          : 'Not available'}
                      </p>
                    </div>
                  </section>

                  <section>
                    <h3 className="font-bold text-slate-900 mb-3">
                      Departments
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedCollege.departments?.length ? (
                        selectedCollege.departments.map((department, index) => (
                          <span
                            key={index}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-sm"
                          >
                            {department}
                          </span>
                        ))
                      ) : (
                        <p className="text-sm text-slate-500">
                          No departments provided.
                        </p>
                      )}
                    </div>
                  </section>

                  <section>
                    <h3 className="font-bold text-slate-900 mb-3">
                      Graduation Years
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedCollege.graduation_years?.length ? (
                        selectedCollege.graduation_years.map((year, index) => (
                          <span
                            key={index}
                            className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-sm"
                          >
                            {year}
                          </span>
                        ))
                      ) : (
                        <p className="text-sm text-slate-500">
                          No graduation years provided.
                        </p>
                      )}
                    </div>
                  </section>

                  <section>
                    <h3 className="font-bold text-slate-900 mb-3">
                      Verification Document
                    </h3>
                    {selectedCollege.verification_document ? (
                      <p className="text-sm text-slate-600 break-all flex items-start gap-2">
                        <FileText size={17} className="shrink-0" />
                        {selectedCollege.verification_document}
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No verification document uploaded.
                      </p>
                    )}
                  </section>

                  <section>
                    <h3 className="font-bold text-slate-900 mb-3">
                      TPO Contacts
                    </h3>
                    {selectedCollege.tpo_contacts?.length ? (
                      <div className="space-y-3">
                        {selectedCollege.tpo_contacts.map((contact) => (
                          <div
                            key={contact.id}
                            className="border border-slate-200 rounded-xl p-4"
                          >
                            <p className="font-semibold text-slate-900">
                              {contact.full_name}
                            </p>
                            <div className="mt-2 space-y-1 text-sm text-slate-600">
                              <p className="flex items-center gap-2">
                                <Mail size={14} /> {contact.email}
                              </p>
                              <p className="flex items-center gap-2">
                                <Phone size={14} />{' '}
                                {contact.phone || 'Not provided'}
                              </p>
                              <p>
                                <strong>Designation:</strong>{' '}
                                {contact.designation || 'Not provided'}
                              </p>
                              <p>
                                <strong>Account status:</strong>{' '}
                                {contact.account_status || 'Unknown'}
                              </p>
                              <p>
                                <strong>Active:</strong>{' '}
                                {contact.is_active === undefined
                                  ? 'Not available'
                                  : contact.is_active
                                    ? 'Yes'
                                    : 'No'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No TPO contacts found.
                      </p>
                    )}
                  </section>

                  <section>
                    <h3 className="font-bold text-slate-900 mb-3">
                      Verification History
                    </h3>
                    {selectedCollege.verification_history?.length ? (
                      <div className="space-y-3">
                        {selectedCollege.verification_history.map((history) => (
                          <div
                            key={history.id}
                            className="border-l-4 border-blue-500 bg-slate-50 rounded-r-xl p-4"
                          >
                            <p className="font-semibold text-slate-900">
                              {history.action}
                            </p>
                            <p className="text-sm text-slate-600 mt-1">
                              {history.previous_status || 'New'} →{' '}
                              {history.new_status}
                            </p>
                            <p className="text-sm text-slate-600 mt-1">
                              <strong>Notes:</strong>{' '}
                              {history.notes || 'No notes'}
                            </p>
                            <p className="text-xs text-slate-500 mt-2">
                              Reviewed by {history.reviewed_by || 'Unknown'}
                              {history.reviewed_at
                                ? ` • ${new Date(history.reviewed_at).toLocaleString()}`
                                : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No verification history available.
                      </p>
                    )}
                  </section>

                  {['PENDING_APPROVAL', 'CORRECTIONS_REQUIRED'].includes(
                    selectedCollege.status,
                  ) && (
                    <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-5">
                      <button
                        onClick={() => handleCollegeApprove(selectedCollege.id)}
                        disabled={collegeActionLoading}
                        className="px-4 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                      >
                        Approve College
                      </button>
                      <button
                        onClick={() =>
                          openDecisionModal('corrections', selectedCollege.id)
                        }
                        disabled={collegeActionLoading}
                        className="px-4 py-2.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-sm font-medium hover:bg-orange-100 disabled:opacity-50"
                      >
                        Request Corrections
                      </button>
                      <button
                        onClick={() =>
                          openDecisionModal('reject', selectedCollege.id)
                        }
                        disabled={collegeActionLoading}
                        className="px-4 py-2.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-sm font-medium hover:bg-red-100 disabled:opacity-50"
                      >
                        Reject College
                      </button>
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Reject / correction notes modal */}
      {decisionModal.open && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900">
                {decisionModal.type === 'reject'
                  ? 'Reject College'
                  : 'Request College Corrections'}
              </h2>
              <button
                onClick={() =>
                  setDecisionModal({
                    open: false,
                    type: '',
                    collegeId: null,
                  })
                }
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-sm text-slate-600 mb-4">
              {decisionModal.type === 'reject'
                ? 'Enter the reason for rejecting this college registration.'
                : 'Describe the corrections required from this college.'}
            </p>

            <textarea
              value={decisionNotes}
              onChange={(e) => setDecisionNotes(e.target.value)}
              rows={5}
              maxLength={decisionModal.type === 'reject' ? 1000 : 2000}
              placeholder={
                decisionModal.type === 'reject'
                  ? 'Enter rejection reason...'
                  : 'Enter required corrections...'
              }
              className="w-full border border-slate-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <p className="text-xs text-slate-400 mt-1">
              Minimum 5 characters. Maximum{' '}
              {decisionModal.type === 'reject' ? 1000 : 2000} characters.
            </p>

            <div className="flex justify-end gap-3 mt-5">
              <button
                onClick={() =>
                  setDecisionModal({
                    open: false,
                    type: '',
                    collegeId: null,
                  })
                }
                disabled={collegeActionLoading}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm"
              >
                Cancel
              </button>

              <button
                onClick={submitCollegeDecision}
                disabled={
                  collegeActionLoading || decisionNotes.trim().length < 5
                }
                className={`px-5 py-2.5 rounded-lg text-white text-sm font-medium disabled:opacity-50 ${
                  decisionModal.type === 'reject'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-orange-600 hover:bg-orange-700'
                }`}
              >
                {collegeActionLoading
                  ? 'Processing...'
                  : decisionModal.type === 'reject'
                    ? 'Confirm Rejection'
                    : 'Submit Corrections'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Workspace>
  )
}

export default AdminDashboard
