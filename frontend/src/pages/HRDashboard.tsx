
import './HRDashboard.css'

function HRDashboard() {
  return (
    <div className="hr-dashboard-page">
      <aside className="hr-dashboard-sidebar">
        <h2>TPP</h2>
        <p>Training &amp; Placement Platform</p>

        <nav>
          <a href="/hr-dashboard.html" className="hr-nav-link active">
            Dashboard
          </a>

          <a href="/company-profile.html" className="hr-nav-link">
            Company Profile
          </a>

          <a href="/recruiter-management.html" className="hr-nav-link">
            Recruiters
          </a>

          <a href="#" className="hr-nav-link">Job Management</a>
          <a href="#" className="hr-nav-link">Applications</a>
          <a href="#" className="hr-nav-link">College Directory</a>
          <a href="#" className="hr-nav-link">Recruitment Activity</a>
        </nav>

        <div className="hr-dashboard-portal">HR Portal</div>
      </aside>

      <main className="hr-dashboard-main">
        <header className="hr-dashboard-header">
          <div>
            <h1>HR Dashboard</h1>
            <p>Welcome to your Training &amp; Placement Platform</p>
          </div>

          <div className="hr-dashboard-user">
            <div className="hr-user-avatar">HR</div>
            <div>
              <strong>HR Manager</strong>
              <span>Administrator</span>
            </div>
          </div>
        </header>

        <section className="hr-welcome-card">
          <div>
            <h2>Welcome Back!</h2>
            <p>
              Manage your company profile, recruiters and college
              connections from one place.
            </p>
          </div>
          <span className="hr-welcome-icon">TPP</span>
        </section>

        <section className="hr-dashboard-stats">
          <div className="hr-stat-card">
            <span>Total Recruiters</span>
            <h2>3</h2>
            <p>Registered recruiters</p>
          </div>

          <div className="hr-stat-card">
            <span>Active Recruiters</span>
            <h2>2</h2>
            <p>Currently active</p>
          </div>

          <div className="hr-stat-card">
            <span>Company Profile</span>
            <h2 className="hr-stat-status">Verified</h2>
            <p>Sample verification status</p>
          </div>

          <div className="hr-stat-card">
            <span>College Connections</span>
            <h2>0</h2>
            <p>Connected colleges</p>
          </div>
        </section>

        <section className="hr-dashboard-content">
          <div className="hr-dashboard-card">
            <div className="hr-section-heading">
              <div>
                <h2>Quick Actions</h2>
                <p>Access your frequently used modules</p>
              </div>
            </div>

            <div className="hr-quick-actions">
              <a href="/company-profile.html" className="hr-action-item">
                <span className="hr-action-icon">🏢</span>
                <div>
                  <strong>Company Profile</strong>
                  <p>View and update company information</p>
                </div>
                <span>→</span>
              </a>

              <a href="/recruiter-management.html" className="hr-action-item">
                <span className="hr-action-icon">👥</span>
                <div>
                  <strong>Recruiter Management</strong>
                  <p>Add, edit and manage recruiters</p>
                </div>
                <span>→</span>
              </a>

              <div className="hr-action-item hr-action-disabled">
                <span className="hr-action-icon">🎓</span>
                <div>
                  <strong>College Directory</strong>
                  <p>College management module – coming next</p>
                </div>
                <span>→</span>
              </div>
            </div>
          </div>

          <div className="hr-dashboard-card">
            <div className="hr-section-heading">
              <div>
                <h2>Recent HR Activity</h2>
                <p>Sample activity overview</p>
              </div>
            </div>

            <div className="hr-activity-list">
              <div className="hr-activity-item">
                <span className="hr-activity-dot"></span>
                <div>
                  <strong>Company Profile</strong>
                  <p>Company profile information is available</p>
                </div>
              </div>

              <div className="hr-activity-item">
                <span className="hr-activity-dot"></span>
                <div>
                  <strong>Recruiter Management</strong>
                  <p>3 sample recruiter records are displayed</p>
                </div>
              </div>

              <div className="hr-activity-item">
                <span className="hr-activity-dot"></span>
                <div>
                  <strong>College Directory</strong>
                  <p>College connections module is pending</p>
                </div>
              </div>
            </div>

            <p className="hr-demo-note">
              Note: Dashboard figures and activity are sample data.
              Actual data will come from backend APIs.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}

export default HRDashboard
