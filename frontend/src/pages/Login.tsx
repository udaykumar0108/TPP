import { useState } from 'react'

// Displays the sign-in form and its current demo-only interactions.
function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Checks the required credentials and reports the current demo login status.
  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!email || !password) {
      alert('Please enter your email and password')
      return
    }

    alert('Login UI is working! Authentication will be connected later.')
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
            className="w-full bg-blue-950 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg transition"
          >
            Login
          </button>

        </form>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-slate-500">
          Training & Placement Platform
          <p className="mt-2">
            Connecting Colleges, Companies and Students
          </p>
        </div>

      </div>
    </div>
  )
}

export default Login