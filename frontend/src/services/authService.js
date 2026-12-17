
import axios from 'axios'
import { API_BASE_URL as API_ORIGIN } from '../config/apiBase'

const API_BASE_URL = `${API_ORIGIN}/api/v1`

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Prevent multiple simultaneous refresh requests.
let refreshPromise = null

// Attach the current access token to API requests.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// Automatically refresh an expired access token.
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/logout')
    ) {
      return Promise.reject(error)
    }

    const refreshToken = localStorage.getItem('refresh_token')

    if (!refreshToken) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      if (!refreshPromise) {
        refreshPromise = axios
          .post(
            `${API_BASE_URL}/auth/refresh`,
            { refresh_token: refreshToken },
            {
              headers: {
                'Content-Type': 'application/json',
              },
            }
          )
          .then((response) => {
            const data = response.data

            localStorage.setItem(
              'access_token',
              data.access_token
            )

            localStorage.setItem(
              'refresh_token',
              data.refresh_token
            )

            return data.access_token
          })
          .finally(() => {
            refreshPromise = null
          })
      }

      const newAccessToken = await refreshPromise

      originalRequest.headers =
        originalRequest.headers || {}

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`

      return api(originalRequest)

    } catch (refreshError) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')

      return Promise.reject(refreshError)
    }
  }
)

// Login
export const loginUser = async (credentials) => {
  const response = await api.post(
    '/auth/login',
    credentials
  )

  return response.data
}

// Refresh token
export const refreshUserToken = async (refresh_token) => {
  const response = await axios.post(
    `${API_BASE_URL}/auth/refresh`,
    { refresh_token }
  )

  return response.data
}

// Logout
export const logoutUser = async (refresh_token) => {
  const response = await api.post(
    '/auth/logout',
    { refresh_token }
  )

  return response.data
}

// Current user
export const getCurrentUser = async () => {
  const response = await api.get('/auth/me')
  return response.data
}

// Build multipart form data for TPO and HR registration.
const createRegistrationFormData = (data) => {
  const formData = new FormData()

  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') {
      return
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        formData.append(key, String(item))
      })
    } else {
      formData.append(key, value)
    }
  })

  return formData
}

// TPO registration - multipart/form-data
export const registerTPO = async (data) => {
  const formData = createRegistrationFormData(data)

  const response = await api.post(
    '/auth/register/tpo',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  )

  return response.data
}

// HR registration - multipart/form-data
export const registerHR = async (data) => {
  const formData = createRegistrationFormData(data)

  const response = await api.post(
    '/auth/register/hr',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  )

  return response.data
}

// Student registration - JSON
export const registerStudent = async (data) => {
  const response = await api.post(
    '/auth/register/student',
    data
  )

  return response.data
}

// Approved colleges
export const getColleges = async () => {
  const response = await api.get('/colleges/approved')
  return response.data
}

// Email verification
export const verifyEmail = async (token) => {
  const response = await api.post(
    '/auth/verify-email',
    { token }
  )

  return response.data
}

// Resend verification email
export const resendVerificationEmail = async (email) => {
  const response = await api.post(
    '/auth/resend-verification',
    { email }
  )

  return response.data
}

// Forgot password
export const forgotPassword = async (email) => {
  const response = await api.post(
    '/auth/forgot-password',
    { email }
  )

  return response.data
}

// Reset password
export const resetPassword = async (token, new_password) => {
  const response = await api.post(
    '/auth/reset-password',
    {
      token,
      new_password,
    }
  )

  return response.data
}

export default api
