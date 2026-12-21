export default function Campus() {
  return (
    <>
      <section className="feat-hero">
        <div className="wrap">
          <div className="feat-hero-inner">
            <div className="rv">
              <h2 className="fh-h1">
                One Link. Multiple Colleges.
                <em>Zero Email Chaos.</em>
              </h2>
              <p className="fh-sub">
                Create a Campus Drive Link for your hiring drive. Add role,
                eligibility criteria, and drive date. Share it on LinkedIn —
                TPOs from colleges respond directly to your dashboard.
              </p>
              <div className="fh-btns">
                <a
                  className="btn-fh-main"
                  style={{
                    cursor: 'pointer',
                    border: 'none',
                    fontFamily: 'inherit',
                  }}
                  href="/hr/register"
                >
                  Create My Drive Link →
                </a>
                <a href="#how-it-works" className="btn-fh-ghost">
                  See How It Works
                </a>
              </div>
            </div>
            <div className="rv">
              <div className="fh-right">
                <div className="fh-url-card">
                  <div className="fh-url-label">Your unique link</div>
                  <div className="fh-url-bar">
                    tpobridge.com/drive/your-company-btech-2026
                  </div>
                  <div className="fh-url-channels">
                    <div className="fh-ch">LinkedIn</div>
                    <div className="fh-ch">WhatsApp TPO Groups</div>
                    <div className="fh-ch">Careers Page</div>
                    <div className="fh-ch">Email Blast</div>
                  </div>
                  <div className="fh-stats-row">
                    <div className="fh-stat">
                      <div className="fh-sv"></div>
                      <div className="fh-sl">Colleges</div>
                    </div>
                    <div className="fh-stat">
                      <div className="fh-sv">10K+</div>
                      <div className="fh-sl">Employers</div>
                    </div>
                    <div className="fh-stat">
                      <div className="fh-sv">FREE</div>
                      <div className="fh-sl">Always</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="probs-sec">
        <div className="wrap">
          <div className="sh center rv">
            <div className="tag">🔍 Problems We Solve</div>
            <h2>
              Before TPOBridge, This Was <span className="gt">Broken</span>
            </h2>
            <p>
              Every feature on TPOBridge exists because real placement officers,
              recruiters, and students faced these exact problems. This is what
              we're permanently fixing.
            </p>
          </div>
          <div className="hub-wrap rv">
            <div className="hub-card">
              <div className="hub-ring">
                <svg
                  viewBox="0 0 24 24"
                  style={{
                    width: '32px',
                    height: '32px',
                    stroke: '#fff',
                    fill: 'none',
                    strokeWidth: '2',
                    strokeLinecap: 'round',
                    strokeLinejoin: 'round',
                  }}
                >
                  <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                  <path d="M2 12l10 5 10-5"></path>
                  <path d="M2 17l10 5 10-5"></path>
                </svg>
              </div>
              <div className="hub-name">TPO Bridge</div>
              <div className="hub-sub">
                The Central Placement Infrastructure · Solves all of this ↓
              </div>
            </div>
            <div className="hub-arrow"></div>
          </div>
          <div className="prob-grid">
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">01</div>
                <div className="prob-ico">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                </div>
              </div>
              <div className="prob-title">
                Drive Coordination via Email Gets Lost
              </div>
              <div className="prob-desc">
                You email 20 colleges. 8 reply. 3 confirm. The rest are a tangle
                of follow-up threads, missed responses, and last-minute
                cancellations.
              </div>
              <div className="prob-badge">Drive Issue</div>
            </div>
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">02</div>
                <div className="prob-ico">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    <path d="M14.05 2a9 9 0 0 1 8 7.94"></path>
                    <path d="M14.05 6A5 5 0 0 1 18 10"></path>
                  </svg>
                </div>
              </div>
              <div className="prob-title">
                No Way to Reach Multiple Colleges at Once
              </div>
              <div className="prob-desc">
                You contact every TPO individually to invite them to your drive.
                No broadcast mechanism. Each message is a separate conversation
                thread.
              </div>
              <div className="prob-badge">No Issue</div>
            </div>
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">03</div>
                <div className="prob-ico">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                    <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
                    <line x1="12" y1="11" x2="16" y2="11"></line>
                    <line x1="12" y1="16" x2="16" y2="16"></line>
                    <line x1="8" y1="11" x2="8.01" y2="11"></line>
                    <line x1="8" y1="16" x2="8.01" y2="16"></line>
                  </svg>
                </div>
              </div>
              <div className="prob-title">
                Eligibility Data Is Always Inconsistent
              </div>
              <div className="prob-desc">
                Every TPO gives you student counts in a different format. You're
                reconciling Excel files from 10 different colleges the night
                before your drive.
              </div>
              <div className="prob-badge">Eligibility Issue</div>
            </div>
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">04</div>
                <div className="prob-ico">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="15" y1="9" x2="9" y2="15"></line>
                    <line x1="9" y1="9" x2="15" y2="15"></line>
                  </svg>
                </div>
              </div>
              <div className="prob-title">
                Drives Cancelled Due to Miscommunication
              </div>
              <div className="prob-desc">
                TPOs confirm verbally but cancel day-of. Dates shift.
                Eligibility mismatches derail drives at the last minute. Your
                recruitment team scrambles.
              </div>
              <div className="prob-badge">Drives Issue</div>
            </div>
          </div>
        </div>
      </section>
      <section className="steps-sec" id="how-it-works">
        <div className="wrap">
          <div className="sh center rv">
            <div className="tag">🛺 Step by Step</div>
            <h2>
              How It Works in <span className="gt">4 Simple Steps</span>
            </h2>
            <p>
              Getting started takes under 5 minutes. Here's exactly what happens
              when you use this feature.
            </p>
          </div>
          <div className="scurve-wrap rv">
            <svg
              className="scurve-svg"
              viewBox="0 0 900 500"
              fill="none"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <linearGradient id="sg1" x1="0" y1="0" x2="1" y2="0">
                  <stop
                    offset="0%"
                    stopColor="#2563eb"
                    stopOpacity="0.7"
                  ></stop>
                  <stop
                    offset="100%"
                    stopColor="#3b82f6"
                    stopOpacity="0.7"
                  ></stop>
                </linearGradient>
                <linearGradient id="sg2" x1="0" y1="0" x2="1" y2="1">
                  <stop
                    offset="0%"
                    stopColor="#3b82f6"
                    stopOpacity="0.7"
                  ></stop>
                  <stop
                    offset="100%"
                    stopColor="#2563eb"
                    stopOpacity="0.7"
                  ></stop>
                </linearGradient>
              </defs>
              <path
                d="M 164,110 Q 450,230 736,110"
                stroke="url(#sg1)"
                strokeWidth="2"
                strokeDasharray="7 5"
                fill="none"
              ></path>
              <path
                d="M 736,150 C 736,300 164,200 164,340"
                stroke="url(#sg2)"
                strokeWidth="2"
                strokeDasharray="7 5"
                fill="none"
              ></path>
              <path
                d="M 164,380 Q 450,260 736,380"
                stroke="url(#sg1)"
                strokeWidth="2"
                strokeDasharray="7 5"
                fill="none"
              ></path>
              <circle
                cx="164"
                cy="110"
                r="5"
                fill="#2563eb"
                opacity="0.6"
              ></circle>
              <circle
                cx="736"
                cy="110"
                r="5"
                fill="#2563eb"
                opacity="0.6"
              ></circle>
              <circle
                cx="164"
                cy="380"
                r="5"
                fill="#2563eb"
                opacity="0.6"
              ></circle>
              <circle
                cx="736"
                cy="380"
                r="5"
                fill="#2563eb"
                opacity="0.6"
              ></circle>
            </svg>
            <div className="step-item tl rv">
              <div className="step-circle">01</div>
              <div className="step-txt">
                <div className="step-lbl">Create Your Campus Drive Link</div>
                <div className="step-desc">
                  From your employer dashboard, create a Drive Link. Add the
                  role, eligibility criteria (CGPA, branches, batch year), and
                  proposed drive date.
                </div>
                <div className="step-time">⏱ 2 minutes</div>
              </div>
            </div>
            <div className="step-item tr rv">
              <div className="step-circle">02</div>
              <div className="step-txt right">
                <div className="step-lbl">Share on LinkedIn &amp; WhatsApp</div>
                <div className="step-desc">
                  Post the link on LinkedIn, share in WhatsApp TPO groups, add
                  to your careers page. Every TPO who sees it can submit their
                  college's interest in one click.
                </div>
                <div className="step-time">⏱ 30 seconds</div>
              </div>
            </div>
            <div className="step-item bl rv">
              <div className="step-circle">03</div>
              <div className="step-txt">
                <div className="step-lbl"> TPOs Respond Directly</div>
                <div className="step-desc">
                  Interested TPOs click your link, verify their student batch
                  size, confirm eligibility match, and submit interest — all
                  structured, all in your dashboard.
                </div>
                <div className="step-time">⏱ Ongoing</div>
              </div>
            </div>
            <div className="step-item br rv">
              <div className="step-circle">04</div>
              <div className="step-txt right">
                <div className="step-lbl">
                  Manage Everything in One Dashboard
                </div>
                <div className="step-desc">
                  Review all TPO responses with college details, student counts,
                  and eligibility data. Shortlist, confirm, and schedule —
                  without a single email thread.
                </div>
                <div className="step-time">⏱ Real-time</div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="gains-sec">
        <div className="wrap">
          <div className="gains-layout">
            <div className="rv-left">
              <div className="tag">🎁 What You Gain</div>
              <div className="sh">
                <h2>
                  Your Placement Cell
                  <br />
                  <span className="gt">Transformed</span>
                </h2>
              </div>
              <div className="gain-items">
                <div className="gain-item rv">
                  <div className="gi-ico">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>One Link Replaces 500 Emails</h4>
                    <p>
                      Your Campus Drive Link is your single point of contact for
                      every college in India. Share once. Manage everything from
                      one dashboard.
                    </p>
                  </div>
                </div>
                <div className="gain-item rv">
                  <div className="gi-ico">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path>
                      <path d="M22 12A10 10 0 0 0 12 2v10z"></path>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>Structured TPO Responses</h4>
                    <p>
                      Every TPO response includes college details, eligible
                      student count, and batch data — in a standardised format.
                      No more reconciling Excel files.
                    </p>
                  </div>
                </div>
                <div className="gain-item rv">
                  <div className="gi-ico">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect
                        x="3"
                        y="11"
                        width="18"
                        height="10"
                        rx="2"
                        ry="2"
                      ></rect>
                      <circle cx="12" cy="5" r="2"></circle>
                      <path d="M12 7v4"></path>
                      <line x1="8" y1="16" x2="8" y2="16"></line>
                      <line x1="16" y1="16" x2="16" y2="16"></line>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>Auto-Filtered Eligibility</h4>
                    <p>
                      TPOs confirm eligibility criteria when they respond. You
                      see only colleges that match your requirements — no manual
                      filtering required.
                    </p>
                  </div>
                </div>
                <div className="gain-item rv">
                  <div className="gi-ico">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                      <polyline points="17 6 23 6 23 12"></polyline>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>Complete Drive Pipeline Dashboard</h4>
                    <p>
                      From first TPO response to confirmed drive to final offer
                      — every stage of your campus drive is tracked and visible.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="rv-right">
              <div
                className="hub-body"
                style={{
                  minHeight: '500px',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img
                  src="/landing/feature-0.png"
                  alt="Campus Drive Analytics"
                  style={{
                    width: '100%',
                    maxWidth: '400px',
                    height: 'auto',
                    borderRadius: '16px',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="feat-cta">
        <div className="wrap">
          <div className="feat-cta-card rv">
            <div className="fcc-tag">🚀 Get Started Free</div>
            <div className="fcc-h2">
              Run Your Next Campus Drive Without a Single Email Thread
            </div>
            <div className="fcc-sub">
              Create your Campus Drive Link in 2 minutes. Share it. Let TPOs
              come to you.
            </div>
            <a
              className="btn-fcc"
              style={{
                cursor: 'pointer',
                border: 'none',
                fontFamily: 'inherit',
              }}
              href="/hr/register"
            >
              Create My Campus Drive Link →
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
