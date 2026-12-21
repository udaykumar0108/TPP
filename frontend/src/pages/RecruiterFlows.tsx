import { useState } from 'react'
const tabs = [
  ['Campus Drive', 'drive', 'rocket'],
  ['Job Post', 'job', 'briefcase'],
  ['Direct Outreach', 'outreach', 'paper-plane'],
]
export function RecruiterFlows() {
  const [selected, setSelected] = useState(0)
  return (
    <section className="flows-sec" id="employer-flows">
      <div className="wrap">
        <div className="flows-header rv">
          <span className="tag tg-purple">How It Works for Employers</span>
          <h2>
            Everything a recruiter needs.
            <br />
            <span className="gt-purple">In three simple flows.</span>
          </h2>
          <p>
            Whether you&#x27;re hiring from campus, posting a job opening, or
            building long-term college relationships — TPOBridge gives you a
            structured, professional way to do it all.
          </p>
        </div>
        <div className="flow-switch">
          {tabs.map(([label, id, icon], i) => (
            <button
              key={id}
              className={
                'flow-tab-btn ft-' + id + (selected === i ? ' active' : '')
              }
              aria-pressed={selected === i}
              onClick={() => setSelected(i)}
            >
              <i className={'fi fi-rr-' + icon} />
              {label}
            </button>
          ))}
        </div>
        <div
          key={selected}
          className={'flow-panel active fp-' + tabs[selected][1]}
        >
          {selected === 0 ? <Drive /> : selected === 1 ? <Job /> : <Outreach />}
        </div>
      </div>
    </section>
  )
}
function Drive() {
  return (
    <>
      <div className="flow-steps rv-left">
        <div className="flow-step">
          <div className="flow-num">1</div>
          <div className="flow-step-content">
            <h4>Sign up as an Employer on TPOBridge</h4>
            <p>
              Create your verified company account in under 2 minutes. Your
              profile becomes your identity on India&#x27;s campus placement
              network — colleges see who you are before engaging.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-clock"></i> Takes 2 minutes
            </span>
          </div>
        </div>
        <div className="flow-step">
          <div className="flow-num">2</div>
          <div className="flow-step-content">
            <h4>Create your Campus Drive Link</h4>
            <p>
              From your dashboard, create a Campus Drive Link with role,
              eligibility criteria, and drive date. This becomes your single
              point of contact for every college.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-link"></i>{' '}
              tpobridge.com/drive/your-company-2026
            </span>
          </div>
        </div>
        <div className="flow-step">
          <div className="flow-num">3</div>
          <div className="flow-step-content">
            <h4>Share on LinkedIn &amp; WhatsApp</h4>
            <p>
              Post your Drive Link on LinkedIn, WhatsApp groups, and your
              careers page. TPOs from colleges across India will see it and
              submit their college&#x27;s interest directly.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-share"></i> LinkedIn · WhatsApp · Email
            </span>
          </div>
        </div>
        <div className="flow-step">
          <div className="flow-num">4</div>
          <div className="flow-step-content">
            <h4>Review TPO responses in your dashboard</h4>
            <p>
              Every TPO who submits interest appears in your dashboard with
              college details, student batch size, and eligibility match.
              Shortlist colleges, confirm drives — zero email threads.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-chart-pie-alt"></i> Dashboard → Drive Link
              Responses
            </span>
          </div>
        </div>
        <div className="flow-cta">
          <a className="btn btn-purple btn-lg" href="/hr/register">
            <i
              className="fi fi-rr-rocket"
              style={{
                fontSize: '13px',
                verticalAlign: 'middle',
                marginRight: '5px',
              }}
            ></i>
            Create Campus Drive Link
          </a>
        </div>
      </div>
      <div className="flow-visual rv-right">
        <div className="flow-mock">
          <div className="flow-mock-bar">
            <div
              className="flow-mock-dot"
              style={{ background: '#ef4444' }}
            ></div>
            <div
              className="flow-mock-dot"
              style={{ background: '#24546a' }}
            ></div>
            <div
              className="flow-mock-dot"
              style={{ background: '#16a34a' }}
            ></div>
            <div className="flow-mock-url">
              tpobridge.com/drive/techcorp-btech-2026
            </div>
          </div>
          <div className="flow-mock-body">
            <div className="fmb-head">
              <div className="fmb-title">
                TechCorp — B.Tech Campus Drive 2026
              </div>
              <span className="fmb-badge live">
                Live · 14 colleges connected
              </span>
            </div>
            <div className="fmb-rows">
              <div className="fmb-row">
                <div className="fmb-row-info">
                  <h5>VJTI Mumbai</h5>
                  <p>Autonomous · B.Tech CSE (120 students) · Mumbai</p>
                </div>
                <span className="fmb-status yes">Interested</span>
              </div>
              <div className="fmb-row">
                <div className="fmb-row-info">
                  <h5>COEP Pune</h5>
                  <p>Govt Autonomous · B.Tech IT (90 students) · Pune</p>
                </div>
                <span className="fmb-status yes">Interested</span>
              </div>
              <div className="fmb-row">
                <div className="fmb-row-info">
                  <h5>MIT Manipal</h5>
                  <p>Private · B.Tech CSE (240 students) · Manipal</p>
                </div>
                <span className="fmb-status rev">Reviewing</span>
              </div>
            </div>
            <div className="fmb-stats">
              <div className="fmb-stat">
                <div
                  className="fmb-stat-val"
                  style={{ color: 'var(--purple)' }}
                >
                  14
                </div>
                <div className="fmb-stat-lbl">Colleges</div>
              </div>
              <div className="fmb-stat">
                <div
                  className="fmb-stat-val"
                  style={{ color: 'var(--blue)' }}
                ></div>
                <div className="fmb-stat-lbl">Candidates</div>
              </div>
              <div className="fmb-stat">
                <div className="fmb-stat-val" style={{ color: 'var(--green)' }}>
                  ₹0
                </div>
                <div className="fmb-stat-lbl">Subscription</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
function Job() {
  return (
    <>
      <div className="flow-steps rv-left">
        <div className="flow-step">
          <div className="flow-num">1</div>
          <div className="flow-step-content">
            <h4>Sign up and create a Job Post Link</h4>
            <p>
              From your TPOBridge dashboard, create a Job Post Link. Add title,
              description, required skills, and eligibility criteria. Your link
              is ready to share in seconds.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-link"></i>{' '}
              tpobridge.com/jobs/your-company-sde-2026
            </span>
          </div>
        </div>
        <div className="flow-step">
          <div className="flow-num">2</div>
          <div className="flow-step-content">
            <h4>Share the link — not your email</h4>
            <p>
              Post the link on LinkedIn, your company page, or any job board.
              Candidates fill a structured form and attach their resume — all
              within TPOBridge. Your inbox stays clean.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-shield-check"></i> No email ID exposed ·
              Structured only
            </span>
          </div>
        </div>
        <div className="flow-step">
          <div className="flow-num">3</div>
          <div className="flow-step-content">
            <h4>Review all applications in one dashboard</h4>
            <p>
              Every application — with resume, contact details, and eligibility
              data — lands in your dashboard. Filter by skills, download resumes
              in bulk, shortlist candidates, and move them through your hiring
              pipeline.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-chart-pie-alt"></i> Dashboard → Job Post
              Applications
            </span>
          </div>
        </div>
        <div className="flow-cta">
          <a className="btn btn-blue btn-lg" href="/hr/register">
            <i
              className="fi fi-rr-briefcase"
              style={{
                fontSize: '13px',
                verticalAlign: 'middle',
                marginRight: '5px',
              }}
            ></i>
            Create Job Post Link
          </a>
        </div>
      </div>
      <div className="flow-visual rv-right">
        <div className="flow-mock">
          <div className="flow-mock-bar">
            <div
              className="flow-mock-dot"
              style={{ background: '#ef4444' }}
            ></div>
            <div
              className="flow-mock-dot"
              style={{ background: '#24546a' }}
            ></div>
            <div
              className="flow-mock-dot"
              style={{ background: '#16a34a' }}
            ></div>
            <div className="flow-mock-url">
              tpobridge.com/jobs/techcorp-sde-2026
            </div>
          </div>
          <div className="flow-mock-body">
            <div className="fmb-head">
              <div className="fmb-title">TechCorp — SDE Fresher 2026</div>
              <span className="fmb-badge live">Live · 234 applications</span>
            </div>
            <div className="fmb-rows">
              <div className="fmb-row">
                <div className="fmb-row-info">
                  <h5>Priya Sharma</h5>
                  <p>B.Tech CSE · CGPA 9.2 · VJTI</p>
                </div>
                <span className="fmb-status yes">Shortlisted</span>
              </div>
              <div className="fmb-row">
                <div className="fmb-row-info">
                  <h5>Rahul Verma</h5>
                  <p>B.Tech IT · CGPA 8.8 · COEP</p>
                </div>
                <span className="fmb-status yes">Shortlisted</span>
              </div>
              <div className="fmb-row">
                <div className="fmb-row-info">
                  <h5>Ananya Patel</h5>
                  <p>B.Tech CSE · CGPA 8.4 · MIT</p>
                </div>
                <span className="fmb-status rev">Reviewing</span>
              </div>
            </div>
            <div className="fmb-stats">
              <div className="fmb-stat">
                <div className="fmb-stat-val" style={{ color: 'var(--blue)' }}>
                  234
                </div>
                <div className="fmb-stat-lbl">Applied</div>
              </div>
              <div className="fmb-stat">
                <div className="fmb-stat-val" style={{ color: 'var(--green)' }}>
                  28
                </div>
                <div className="fmb-stat-lbl">Shortlisted</div>
              </div>
              <div className="fmb-stat">
                <div
                  className="fmb-stat-val"
                  style={{ color: 'var(--purple)' }}
                >
                  7.5+
                </div>
                <div className="fmb-stat-lbl">Avg CGPA</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
function Outreach() {
  return (
    <>
      <div className="flow-steps rv-left">
        <div className="flow-step">
          <div className="flow-num">1</div>
          <div className="flow-step-content">
            <h4>Find colleges in the TPOBridge network</h4>
            <p>
              Browse the TPOBridge college network from your dashboard. Filter
              by location, institution type, or branch specialisation to find
              colleges that match your hiring requirements.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-search"></i> verified colleges pan-India
            </span>
          </div>
        </div>
        <div className="flow-step">
          <div className="flow-num">2</div>
          <div className="flow-step-content">
            <h4>Send a structured hiring request</h4>
            <p>
              Select the college and send a hiring request with your job
              details, eligibility criteria, and proposed drive date. The
              request lands directly in the TPO&#x27;s dashboard — professional
              and impossible to miss.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-paper-plane"></i> Delivered directly to TPO
              dashboard
            </span>
          </div>
        </div>
        <div className="flow-step">
          <div className="flow-num">3</div>
          <div className="flow-step-content">
            <h4>Manage responses &amp; build relationships</h4>
            <p>
              When a TPO accepts your request, the drive is scheduled and
              tracked. Every interaction is saved in your Company CRM, building
              an institutional record of your campus hiring relationships.
            </p>
            <span className="flow-step-meta">
              <i className="fi fi-rr-database"></i> Auto-saved to Company CRM
            </span>
          </div>
        </div>
        <div className="flow-cta">
          <a
            className="btn btn-green btn-lg"
            style={{
              background: 'var(--green)',
              color: '#fff',
              boxShadow: '0 2px 14px rgba(16,185,129,.3)',
            }}
            href="/hr/register"
          >
            <i
              className="fi fi-rr-paper-plane"
              style={{
                fontSize: '13px',
                verticalAlign: 'middle',
                marginRight: '5px',
              }}
            ></i>
            Start Sending Requests
          </a>
        </div>
      </div>
      <div className="flow-visual rv-right">
        <div
          className="flow-mock"
          style={{
            padding: '0',
            overflow: 'hidden',
            display: 'flex',
            border: '1px solid #e2e8f0',
            minHeight: '400px',
          }}
        >
          <img
            src="/landing/handshake.jpg"
            alt="Direct Outreach Handshake"
            style={{
              width: '100%',
              minHeight: '400px',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      </div>
    </>
  )
}
