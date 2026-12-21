import { BadgeCheck, GraduationCap, Link2 } from 'lucide-react'

export default function ProfilePreview() {
  return (
    <div className="profile-preview">
      <div>
        <GraduationCap size={46} />
        <strong>College placement profile</strong>
        <BadgeCheck size={20} />
      </div>
      <small>Graduating class</small>
      {[
        ['Computer Science', 180],
        ['Electronics', 120],
        ['Mechanical Engineering', 90],
      ].map(([label, count]) => (
        <div key={label}>
          <span>{label}</span>
          <b>{count}</b>
        </div>
      ))}
      <a href="/tpo/register">
        <Link2 size={18} /> Create your profile
      </a>
    </div>
  )
}
