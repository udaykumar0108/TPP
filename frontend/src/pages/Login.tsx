import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { apiFetch } from '../services/api'
import { useAuth } from '../auth/useAuth'
import type { AuthToken } from '../auth/types'

// Displays the sign-in form and its current demo-only interactions.
function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { setSession } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const registrationState = location.state as {
    registered?: boolean
    pendingVerification?: boolean
    documentUploadError?: string
  } | null

  // Checks the required credentials and reports the current demo login status.
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const session = await apiFetch<AuthToken>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
      setSession(session)
      if (session.user.role === 'PlatformAdmin') navigate('/admin')
      else if (session.user.role === 'HR' && session.user.accountStatus === 'PendingVerification') {
        navigate('/hr/company-verification')
      } else navigate('/dashboard')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Login failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-10">

      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">

        {/* Logo and Heading */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-950 text-white rounded-2xl flex items-center justify-center mx-auto text-2xl font-bold">
            T
          </div>

          <h1 className="text-3xl font-bold text-slate-800 mt-5">
            Welcome Back!
          </h1>

          <p className="text-slate-500 mt-2">
            Sign in to your TPP account
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">
          {registrationState?.registered && (
            <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              Registration submitted. Your email and organization verification status is pending.
              {registrationState.documentUploadError && (
                <p className="mt-2 text-red-700">
                  The account was created, but the verification document upload failed: {registrationState.documentUploadError}. Sign in to retry from College Profile.
                </p>
              )}
            </div>
          )}
          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
          )}

          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Email Address
            </label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-600"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-sm text-blue-700"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {/* Remember Me and Forgot Password */}
          <div className="flex items-center justify-between text-sm">

            <p className="text-slate-500">This session is stored for this browser tab.</p>

            <Link to="/forgot-password" className="text-blue-700 font-semibold hover:underline">
              Forgot password?
            </Link>

          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-blue-950 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg transition disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Signing in...' : 'Login'}
          </button>

        </form>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-slate-500">
          Training & Placement Platform
          <p className="mt-2">
            Connecting Colleges, Companies and Students
          </p>
          <p className="mt-3">
            <Link to="/student/register" className="text-blue-700 hover:underline">Student registration</Link>
          </p>
          <p className="mt-2">
            <Link to="/hr/register" className="text-blue-700 hover:underline">HR and company registration</Link>
          </p>
          <p className="mt-2">
            <Link to="/verify-email" className="text-blue-700 hover:underline">Resend email verification</Link>
          </p>
        </div>

      </div>
    </div>
  )
}

export default Login