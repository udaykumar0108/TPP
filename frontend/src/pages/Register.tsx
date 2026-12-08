
import { useState } from 'react'

// Lets a visitor choose a registration role and previews its registration path.
function Register() {
  const [role, setRole] = useState('TPO')

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-950 text-white rounded-2xl flex items-center justify-center mx-auto text-2xl font-bold">
            T
          </div>

          <h1 className="text-3xl font-bold text-slate-800 mt-5">
            Create Your Account
          </h1>

          <p className="text-slate-500 mt-2">
            Join the Training & Placement Platform
          </p>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Register as
          </label>

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="TPO">Training & Placement Officer (TPO)</option>
            <option value="HR">Company HR</option>
          </select>
        </div>

        <div className="bg-blue-50 rounded-lg p-5 mb-6">
          <h2 className="font-bold text-blue-950 text-lg">
            {role === 'TPO' ? 'College Registration' : 'Company Registration'}
          </h2>

          <p className="text-sm text-slate-600 mt-2">
            {role === 'TPO'
              ? 'Register your college and manage student placement activities.'
              : 'Register your company and manage campus recruitment activities.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => alert(`${role} registration selected. The registration form will be added next.`)}
          className="w-full bg-blue-950 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg transition"
        >
          Continue
        </button>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <a href="/" className="text-blue-700 font-semibold hover:underline">
            Login
          </a>
        </p>
      </div>
    </div>
  )
}

export default Register
