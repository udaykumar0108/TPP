import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../services/api'

type RecoveryMode = 'verify' | 'forgot' | 'reset'

export default function AccountRecovery({ mode }: { mode: RecoveryMode }) {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')
    setSaving(true)
    try {
      if (mode === 'verify') {
        if (token) {
          await apiFetch('/api/v1/auth/verify-email', {
            method: 'POST',
            body: JSON.stringify({ token }),
          })
          setMessage('Email verified. You can now sign in when your account is active.')
        } else {
          const result = await apiFetch<{ message: string }>('/api/v1/auth/resend-verification', {
            method: 'POST',
            body: JSON.stringify({ email }),
          })
          setMessage(result.message)
        }
      } else if (mode === 'forgot') {
        const result = await apiFetch<{ message: string }>('/api/v1/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        })
        setMessage(result.message)
      } else {
        await apiFetch('/api/v1/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ token, new_password: password }),
        })
        setMessage('Password reset successfully. Please sign in with your new password.')
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The request could not be completed.')
    } finally {
      setSaving(false)
    }
  }

  const title = mode === 'verify'
    ? 'Verify your email'
    : mode === 'forgot'
      ? 'Forgot your password?'
      : 'Reset your password'

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <h2 className="text-2xl font-bold text-slate-800">{title}</h2>
        <p className="mt-2 text-sm text-slate-600">
          {mode === 'verify' && (token ? 'Confirm the email address linked to your account.' : 'Enter your email to request a new verification message.')}
          {mode === 'forgot' && 'If an account exists, password reset instructions will be sent when email delivery is configured.'}
          {mode === 'reset' && 'Choose a new password for your account.'}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'forgot' && (
            <label className="block text-sm font-medium text-slate-700">
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
          )}
          {mode === 'verify' && !token && (
            <label className="block text-sm font-medium text-slate-700">
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
          )}
          {mode === 'reset' && (
            <>
              {!token && <p className="text-sm text-red-700">This reset link is missing its token.</p>}
              <label className="block text-sm font-medium text-slate-700">
                New password
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
            </>
          )}
          {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={saving || ((mode === 'verify' || mode === 'reset') && !token)}
            className="w-full rounded-lg bg-blue-950 px-4 py-3 font-semibold text-white disabled:opacity-60"
          >
            {saving ? 'Please wait...' : mode === 'verify' ? (token ? 'Verify email' : 'Resend verification') : mode === 'forgot' ? 'Send reset instructions' : 'Reset password'}
          </button>
        </form>
        <Link to="/login" className="mt-5 inline-block text-sm font-semibold text-blue-700 hover:underline">
          Back to sign in
        </Link>
      </section>
    </main>
  )
}
