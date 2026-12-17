import { useState } from 'react'
import { saveSession } from '../auth/session'
import type { AuthToken } from '../auth/types'
import { apiFetch } from '../services/api'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState(() => {
    const reason = new URLSearchParams(window.location.search).get('reason')
    if (reason === 'expired') return 'Your session expired. Please sign in again.'
    if (reason === 'logout') return 'You have been signed out.'
    return ''
  })

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setErrorMessage('')
    setIsSubmitting(true)

    try {
      const session = await apiFetch<AuthToken>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      })
      saveSession(session)

      const legacySession = {
        access_token: session.accessToken,
        token_type: session.tokenType,
        role: session.user.role,
        full_name: session.user.fullName,
      }
      const legacyStorage = rememberMe ? window.localStorage : window.sessionStorage
      const otherLegacyStorage = rememberMe ? window.sessionStorage : window.localStorage
      otherLegacyStorage.removeItem('tpp.auth.session')
      legacyStorage.setItem('tpp.auth.session', JSON.stringify(legacySession))

      if (session.user.role === 'PlatformAdmin') {
        window.location.replace('/admin')
      } else if (
        session.user.role === 'HR' &&
        session.user.accountStatus === 'PendingVerification'
      ) {
        window.location.replace('/hr/company-verification')
      } else if (session.user.role === 'HR' || session.user.role === 'TPO' || session.user.role === 'Student') {
        window.location.replace('/dashboard')
      } else {
        setErrorMessage('This account role does not have a supported dashboard.')
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Sign in failed. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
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
        <form onSubmit={handleLogin} className="space-y-5" aria-busy={isSubmitting}>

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

          {errorMessage && (
            <p className="text-sm text-red-700" role="alert">
              {errorMessage}
            </p>
          )}

          {/* Remember Me and Forgot Password */}
          <div className="flex items-center justify-between text-sm">

            <label className="flex items-center gap-2 text-slate-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>

            <button
              type="button"
              onClick={() => alert('Password reset will be implemented later.')}
              className="text-blue-700 font-semibold hover:underline"
            >
              Forgot password?
            </button>

          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-950 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg transition"
          >
            {isSubmitting ? 'Signing inΓÇª' : 'Login'}
          </button>

        </form>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-slate-500">
          Training & Placement Platform
          <p className="mt-2">
            Connecting Colleges, Companies and Students
          </p>
          <p className="mt-4">
            New to TPP?{' '}
            <a href="/register" className="text-blue-700 font-semibold hover:underline">
              Register
            </a>
          </p>
        </div>

      </div>
    </div>
  )
}

export default Login
