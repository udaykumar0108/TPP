import { Link } from 'react-router-dom'

const registrationOptions = [
  {
    title: 'Student',
    description: 'Find opportunities and manage your placement profile.',
    path: '/student/register',
  },
  {
    title: 'TPO / College',
    description: 'Register your college and manage placement activities.',
    path: '/tpo/register',
  },
  {
    title: 'HR / Company',
    description: 'Register your company and manage campus recruitment.',
    path: '/hr/register',
  },
  {
    title: 'Opportunity Provider',
    description:
      'Register as a training partner or workshop and certification provider.',
    path: '/provider/register',
  },
]

export default function Register() {
  return (
    <main className="hub hub-choice">
      <div className="hub-width">
        <h2>Choose your account type</h2>
        <div className="hub-options">
          {registrationOptions.map((option, i) => (
            <Link key={option.path} to={option.path} className="hub-option">
              <div
                className="hub-image"
                style={{ backgroundPosition: [25, 50, 75, 100][i] + '% 25%' }}
              />
              <div className="hub-option-copy">
                <h3>{option.title}</h3>
                <p>{option.description}</p>
                <span>Continue →</span>
              </div>
            </Link>
          ))}
        </div>
        <p className="hub-member">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </main>
  )
}
