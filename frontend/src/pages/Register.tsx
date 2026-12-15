import { Link } from 'react-router-dom'

const registrationOptions = [
  {
    title: 'Student',
    description: 'Find opportunities and manage your placement profile.',
    path: '/student/register',
    icon: '≡ƒÄô',
  },
  {
    title: 'TPO / College',
    description: 'Register your college and manage placement activities.',
    path: '/tpo/register',
    icon: '≡ƒÅ½',
  },
  {
    title: 'HR / Company',
    description: 'Register your company and manage campus recruitment.',
    path: '/hr/register',
    icon: '🏢',
  },
  {
    title: 'Opportunity Provider',
    description: 'Register as a training partner or workshop and certification provider.',
    path: '/provider/register',
    icon: '🤝',
  },
]

export default function Register() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-5xl rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <header className="mb-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-950 text-2xl font-bold text-white" aria-hidden="true">
            T
          </div>
          <h1 className="mt-5 text-3xl font-bold text-slate-800">
            New User? Create an Account
          </h1>
          <p className="mt-2 text-slate-600">
            Choose your account type to get started with the Training &amp; Placement Platform.
          </p>
        </header>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {registrationOptions.map((option) => (
            <Link
              key={option.path}
              to={option.path}
              className="group flex min-h-56 flex-col rounded-xl border border-slate-200 p-6 transition hover:border-blue-500 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <span className="text-3xl" aria-hidden="true">{option.icon}</span>
              <h2 className="mt-4 text-xl font-semibold text-slate-900">{option.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{option.description}</p>
              <span className="mt-5 font-semibold text-blue-700 group-hover:text-blue-800">
                Continue <span aria-hidden="true">ΓåÆ</span>
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-700 hover:underline">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  )
}
