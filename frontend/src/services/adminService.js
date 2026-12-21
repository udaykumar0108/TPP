
import axios from 'axios'
import { API_BASE_URL } from '../config/apiBase'
import { getAccessToken } from '../auth/session'

const api = axios.create({ baseURL: API_BASE_URL + '/api' })
api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

// Dashboard statistics
export const getDashboardStats = async () => {
  const response = await api.get('/admin/dashboard/stats')
  return response.data
}

// TPO approval requests
export const getTPORequests = async () => {
  const response = await api.get('/admin/tpo-requests')
  return response.data
}

// HR approval requests
export const getHRRequests = async () => {
  const response = await api.get('/admin/hr-requests')
  return response.data
}

// Approve TPO or HR account
export const approveUser = async (userId) => {
  const response = await api.patch(`/admin/users/${userId}/approve`)
  return response.data
}

// Reject TPO or HR account
export const rejectUser = async (userId) => {
  const response = await api.patch(`/admin/users/${userId}/reject`)
  return response.data
}

// Get colleges with search, status and pagination
export const getColleges = async (params = {}) => {
  const response = await api.get('/admin/colleges', { params })
  return response.data
}

// Get college details
export const getCollegeDetails = async (collegeId) => {
  const response = await api.get(`/admin/colleges/${collegeId}`)
  return response.data
}

// Approve college
export const approveCollege = async (collegeId) => {
  const response = await api.post(`/admin/colleges/${collegeId}/approve`)
  return response.data
}

// Reject college
export const rejectCollege = async (collegeId, reason) => {
  const response = await api.post(
    `/admin/colleges/${collegeId}/reject`,
    { reason }
  )
  return response.data
}

// Request college corrections
export const requestCollegeCorrections = async (collegeId, notes) => {
  const response = await api.post(
    `/admin/colleges/${collegeId}/request-corrections`,
    { notes }
  )
  return response.data
}
// Admin Settings - Get profile
export const getAdminProfile = async () => {
  const response = await api.get('/admin/profile')
  return response.data
}

// Admin Settings - Update profile
export const updateAdminProfile = async (data) => {
  const response = await api.patch('/admin/profile', data)
  return response.data
}

// Admin Settings - Change password
export const changeAdminPassword = async (data) => {
  const response = await api.post('/admin/change-password', data)
  return response.data
}


// Get platform-wide settings
export const getPlatformSettings = async () => {
  const response = await api.get('/admin/settings')
  return response.data
}

// Update platform-wide settings
export const updatePlatformSettings = async (data) => {
  const response = await api.patch('/admin/settings', data)
  return response.data
}


// --------------------------------------------------
// STUDENT MANAGEMENT
// --------------------------------------------------

// Get students with search, status filter and pagination
export const getStudents = async (params = {}) => {
  const response = await api.get('/admin/students', { params })
  return response.data
}

// Get individual student details
export const getStudentDetails = async (studentId) => {
  const response = await api.get(`/admin/students/${studentId}`)
  return response.data
}

// Update student account status
export const updateStudentStatus = async (studentId, accountStatus) => {
  const response = await api.patch(
    `/admin/students/${studentId}/status`,
    { account_status: accountStatus }
  )
  return response.data
}