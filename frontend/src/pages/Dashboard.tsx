
// Shows high-level summaries of students, events, jobs, and notifications.
function Dashboard() {
  const stats = [
    { title: 'Total Students', value: '0', icon: '🎓' },
    { title: 'Upcoming Events', value: '0', icon: '📅' },
    { title: 'Career Opportunities', value: '0', icon: '💼' },
    { title: 'Unread Notifications', value: '0', icon: '🔔' },
  ]

  return (
    <div>
      <h2 className="text-xl font-semibold text-slate-800 mb-2">
        Welcome to TPP Portal
      </h2>

      <p className="text-slate-500 mb-6">
        Here's an overview of your training and placement activities.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm"
          >
            <div className="text-2xl mb-3">{stat.icon}</div>
            <p className="text-sm text-slate-500">{stat.title}</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">
              {stat.value}
            </h3>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Dashboard
