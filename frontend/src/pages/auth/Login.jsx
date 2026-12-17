import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  BriefcaseBusiness,
  ShieldCheck,
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'

function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setSubmitting(true)

    try {
      const user = await login(email, password)

      const role = user.role

      const dashboardRoutes = {
        PLATFORM_ADMIN: '/admin/dashboard',
        TPO: '/tpo/dashboard',
        HR: '/hr/dashboard',
        STUDENT: '/student/dashboard',
      }

      if (!dashboardRoutes[role]) {
        setError('Your account has an invalid role.')
        return
      }

      navigate(dashboardRoutes[role])
    } catch (err) {
      const responseData = err.response?.data

let message = 'Unable to login. Please check your connection and try again.'

if (typeof responseData?.detail === 'string') {
  message = responseData.detail
} else if (Array.isArray(responseData?.detail)) {
  message = responseData.detail
    .map((item) => item.msg)
    .join(', ')
}

setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">

      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-xl overflow-hidden grid md:grid-cols-2">

        {/* Left side */}
        <div className="hidden md:flex flex-col justify-between bg-slate-950 text-white p-12">

          <div>
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-3 rounded-xl">
                <GraduationCap size={28} />
              </div>

              <div>
                <h1 className="text-2xl font-bold">
                  TPP Platform
                </h1>
                <p className="text-slate-400 text-sm">
                  Training & Placement Platform
                </p>
              </div>
            </div>

            <div className="mt-20">
              <h2 className="text-4xl font-bold leading-tight">
                Connect Education
                <br />
                With Opportunities.
              </h2>

              <p className="mt-6 text-slate-300 leading-7">
                A centralized platform connecting students,
                colleges, placement officers and recruiters
                to simplify the hiring journey.
              </p>
            </div>
          </div>

          <div className="space-y-5">

            <div className="flex items-center gap-4">
              <div className="bg-slate-800 p-3 rounded-xl">
                <GraduationCap />
              </div>
              <div>
                <h3 className="font-semibold">Students</h3>
                <p className="text-sm text-slate-400">
                  Discover career opportunities
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="bg-slate-800 p-3 rounded-xl">
                <BriefcaseBusiness />
              </div>
              <div>
                <h3 className="font-semibold">Recruiters</h3>
                <p className="text-sm text-slate-400">
                  Connect with talented students
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="bg-slate-800 p-3 rounded-xl">
                <ShieldCheck />
              </div>
              <div>
                <h3 className="font-semibold">Placement Officers</h3>
                <p className="text-sm text-slate-400">
                  Manage placement activities
                </p>
              </div>
            </div>

          </div>

          <p className="text-xs text-slate-500">
            © 2026 TPP Platform. All rights reserved.
          </p>
        </div>

        {/* Right side */}
        <div className="flex items-center justify-center p-7 sm:p-12">

          <div className="w-full max-w-md">

            <div className="md:hidden flex justify-center mb-8">
              <div className="bg-blue-600 text-white p-3 rounded-xl">
                <GraduationCap size={30} />
              </div>
            </div>

            <div className="mb-8">
              <p className="text-blue-600 font-semibold text-sm">
                WELCOME BACK
              </p>

              <h2 className="text-3xl font-bold text-slate-900 mt-2">
                Sign in to your account
              </h2>

              <p className="text-slate-500 mt-3">
                Enter your registered email and password
                to continue.
              </p>
            </div>

            {error && (
              <div className="mb-5 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Email */}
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
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                    className="w-full border border-slate-200 rounded-xl py-3.5 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Password
                </label>

                <div className="relative">
                  <Lock
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full border border-slate-200 rounded-xl py-3.5 pl-12 pr-12 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />
                    }
                  </button>
                </div>
              </div>

              {/* Remember and forgot */}
              <div className="flex items-center justify-between text-sm">

                <label className="flex items-center gap-2 text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-blue-600"
                  />
                  Remember me
                </label>

                <Link
                  to="/forgot-password"
                  className="text-blue-600 font-semibold hover:underline"
                >
                  Forgot password?
                </Link>

              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 transition"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
                {!submitting && <ArrowRight size={19} />}
              </button>

            </form>

            <div className="mt-8 text-center text-sm text-slate-500">
              Don't have an account?{' '}
              <Link
                to="/register"
                className="text-blue-600 font-semibold hover:underline"
              >
                Create an account
              </Link>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

export default Login