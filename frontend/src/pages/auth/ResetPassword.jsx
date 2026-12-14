
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  GraduationCap,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
} from 'lucide-react'
import { resetPassword } from '../../services/authService'

function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (submitting || success) return

    setError('')
    setSuccess('')

    if (!token) {
      setError('Password reset token is missing. Please request a new link.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      setError(
        'Password must contain at least 8 characters, including uppercase, lowercase, number and special character.'
      )
      return
    }

    setSubmitting(true)

    try {
      const response = await resetPassword(token, password)

      setSuccess(
        response.message || 'Your password has been reset successfully.'
      )

      setPassword('')
      setConfirmPassword('')
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Invalid or expired reset link. Please request a new one.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">

        <div className="flex justify-center mb-6">
          <div className="bg-blue-600 text-white p-4 rounded-xl">
            <GraduationCap size={32} />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-center text-slate-900">
          Reset Password
        </h1>

        <p className="text-slate-500 text-center mt-3">
          Create a new password for your TPP account.
        </p>

        {error && (
          <div className="mt-6 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 bg-green-50 border border-green-200 text-green-700 rounded-xl p-3 text-sm">
            {success}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="block mt-3 font-semibold text-green-800 hover:underline"
            >
              Go to Login
            </button>
          </div>
        )}

        {!success && (
          <form onSubmit={handleSubmit} className="mt-7 space-y-5">

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                New Password
              </label>

              <div className="relative">
                <Lock
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  required
                  disabled={submitting}
                  className="w-full border border-slate-200 rounded-xl py-3.5 pl-12 pr-12 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Confirm New Password
              </label>

              <div className="relative">
                <Lock
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  required
                  disabled={submitting}
                  className="w-full border border-slate-200 rounded-xl py-3.5 pl-12 pr-12 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                >
                  {showConfirmPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Password must contain at least 8 characters, uppercase,
              lowercase, a number and a special character.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3.5 rounded-xl transition"
            >
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>

          </form>
        )}

        <div className="mt-7 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-blue-600 font-semibold text-sm hover:underline"
          >
            <ArrowLeft size={17} />
            Back to Login
          </Link>
        </div>

      </div>
    </div>
  )
}

export default ResetPassword
