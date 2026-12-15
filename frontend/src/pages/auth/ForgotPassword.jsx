
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  GraduationCap,
  Mail,
  ArrowLeft,
  CheckCircle,
} from 'lucide-react'
import { forgotPassword } from '../../services/authService'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (submitting) return

    setMessage('')
    setError('')

    const normalizedEmail = email.trim()

    if (!normalizedEmail) {
      setError('Please enter your email address.')
      return
    }

    setSubmitting(true)

    try {
      const response = await forgotPassword(normalizedEmail)

      setMessage(
        response.message ||
        'If your account exists, a password reset link will be sent.'
      )
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to process your request. Please try again.'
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
          Forgot Password?
        </h1>

        <p className="text-slate-500 text-center mt-3">
          Enter your registered email address. If your account exists,
          we'll send you a password reset link.
        </p>

        {message && (
          <div className="mt-6 bg-green-50 border border-green-200 text-green-700 rounded-xl p-4 text-sm flex gap-2">
            <CheckCircle size={20} className="shrink-0" />
            <p>{message}</p>
          </div>
        )}

        {error && (
          <div className="mt-6 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Email Address
            </label>

            <div className="relative">
              <Mail
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your registered email"
                autoComplete="email"
                required
                disabled={submitting}
                className="w-full border border-slate-200 rounded-xl py-3.5 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3.5 rounded-xl transition"
          >
            {submitting ? 'Sending...' : 'Send Reset Link'}
          </button>

        </form>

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

export default ForgotPassword
