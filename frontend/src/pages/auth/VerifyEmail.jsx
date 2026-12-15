
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  verifyEmail,
  resendVerificationEmail,
} from '../../services/authService'

import {
  CheckCircle,
  AlertCircle,
  Mail,
  LoaderCircle,
} from 'lucide-react'

function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [resendMessage, setResendMessage] = useState('')
  const [resending, setResending] = useState(false)

  useEffect(() => {
    let cancelled = false

    const verify = async () => {
      if (!token) {
        setStatus('invalid')
        setMessage('Verification token is missing.')
        return
      }

      try {
        const result = await verifyEmail(token)

        if (!cancelled) {
          setStatus('success')
          setMessage(
            result.message || 'Your email has been verified successfully.'
          )
        }
      } catch (error) {
        if (!cancelled) {
          setStatus('error')

          const detail = error.response?.data?.detail

          setMessage(
            typeof detail === 'string'
              ? detail
              : 'Verification failed. Your link may have expired or already been used.'
          )
        }
      }
    }

    verify()

    return () => {
      cancelled = true
    }
  }, [token])

  const handleResend = async (event) => {
    event.preventDefault()

    setResending(true)
    setResendMessage('')

    try {
      const result = await resendVerificationEmail(email.trim())

      setResendMessage(
        result.message || 'If the account is eligible, a verification email will be sent.'
      )
    } catch (error) {
      const detail = error.response?.data?.detail

      setResendMessage(
        typeof detail === 'string'
          ? detail
          : 'Unable to process your request. Please try again.'
      )
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4">

      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">

        <div className="text-center">

          <div className="inline-flex items-center justify-center bg-blue-100 text-blue-700 p-3 rounded-xl">
            <Mail size={30} />
          </div>

          <h1 className="text-2xl font-bold text-slate-900 mt-4">
            TPP Platform
          </h1>

          <p className="text-slate-500 mt-2">
            Email Verification
          </p>

        </div>

        {status === 'loading' && (
          <div className="text-center mt-8">

            <LoaderCircle
              size={42}
              className="animate-spin text-blue-600 mx-auto"
            />

            <p className="mt-4 text-slate-600">
              Verifying your email...
            </p>

          </div>
        )}

        {status === 'success' && (
          <div className="text-center mt-8">

            <CheckCircle
              size={58}
              className="text-green-600 mx-auto"
            />

            <h2 className="text-xl font-semibold text-green-700 mt-4">
              Email Verified Successfully!
            </h2>

            <p className="text-slate-600 mt-3">
              {message}
            </p>

            <div className="mt-5 bg-blue-50 border border-blue-100 rounded-xl p-4">

              <p className="text-sm text-blue-800">
                Your email is verified. Your account may still require
                organization or administrator approval before login.
              </p>

            </div>

            <Link
              to="/"
              className="inline-block mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
            >
              Go to Login
            </Link>

          </div>
        )}

        {(status === 'error' || status === 'invalid') && (
          <div className="mt-8">

            <div className="text-center">

              <AlertCircle
                size={58}
                className="text-red-600 mx-auto"
              />

              <h2 className="text-xl font-semibold text-red-700 mt-4">
                Verification Unsuccessful
              </h2>

              <p className="text-slate-600 mt-3">
                {message}
              </p>

            </div>

            <form onSubmit={handleResend} className="mt-8">

              <label className="block text-sm font-medium text-slate-700 mb-2">
                Registered Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your registered email"
                required
                className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />

              <button
                type="submit"
                disabled={resending}
                className="w-full mt-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-3 rounded-lg"
              >
                {resending
                  ? 'Sending...'
                  : 'Resend Verification Email'}
              </button>

              {resendMessage && (
                <p className="text-sm text-slate-600 mt-4 text-center">
                  {resendMessage}
                </p>
              )}

            </form>

            <div className="text-center mt-6">
              <Link
                to="/"
                className="text-blue-600 hover:underline"
              >
                Back to Login
              </Link>
            </div>

          </div>
        )}

      </div>
    </div>
  )
}

export default VerifyEmail
