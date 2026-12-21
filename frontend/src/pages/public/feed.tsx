export default function Feed() {
  return (
    <>
      <section className="feat-hero">
        <div className="wrap">
          <div className="feat-hero-inner">
            <div className="rv">
              <h2 className="fh-h1">
                The Professional Feed Built Exclusively
                <em>for Placement Officers</em>
              </h2>
              <p className="fh-sub">
                A curated, real-time stream of job postings, campus drive
                announcements, and placement news from across the Acme
                University ecosystem — keeping TPOs informed without the noise
                of general social platforms.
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
                  View My Feed →
                </a>
                <a href="#how-it-works" className="btn-fh-ghost">
                  See What's Inside
                </a>
              </div>
            </div>
            <div className="rv">
              <div className="fh-right">
                <div className="fh-url-card">
                  <div className="fh-url-label">Your unique link</div>
                  <div className="fh-url-bar">tpobridge.com/feed</div>
                  <div className="fh-url-channels">
                    <div className="fh-ch">Drive Alerts</div>
                    <div className="fh-ch">Job Postings</div>
                    <div className="fh-ch">Peer Updates</div>
                    <div className="fh-ch">Industry News</div>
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
                  <i className="fi fi-rr-folder-open"></i>
                </div>
              </div>
              <div className="prob-title">
                No Central Tracking for All Drives
              </div>
              <div className="prob-desc">
                Active drives are tracked in Excel, pending drives are in email,
                completed drives are in someone's memory. No single source of
                truth exists.
              </div>
              <div className="prob-badge">No Issue</div>
            </div>
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">02</div>
                <div className="prob-ico">
                  <i className="fi fi-rr-envelope-download"></i>
                </div>
              </div>
              <div className="prob-title">
                Offer Letters Scattered Across Emails
              </div>
              <div className="prob-desc">
                Final offers are sent over email, WhatsApp, and portals.
                Tracking which students accepted which offer requires
                cross-referencing 6 different sources.
              </div>
              <div className="prob-badge">Offer Issue</div>
            </div>
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">03</div>
                <div className="prob-ico">
                  <i className="fi fi-rr-brain"></i>
                </div>
              </div>
              <div className="prob-title">
                Institutional Memory Dies With the TPO
              </div>
              <div className="prob-desc">
                When a placement officer leaves, every employer relationship,
                every past drive record, and every negotiated term walks out the
                door. Zero continuity.
              </div>
              <div className="prob-badge">Institutional Issue</div>
            </div>
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">04</div>
                <div className="prob-ico">
                  <i className="fi fi-rr-eye"></i>
                </div>
              </div>
              <div className="prob-title">Management Has No Visibility</div>
              <div className="prob-desc">
                College owners and principals want to know placement progress —
                but the TPO can only give a verbal update. No live data, no
                reports, no dashboard.
              </div>
              <div className="prob-badge">Management Issue</div>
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
                    stopColor="#10b981"
                    stopOpacity="0.7"
                  ></stop>
                  <stop
                    offset="100%"
                    stopColor="#34d399"
                    stopOpacity="0.7"
                  ></stop>
                </linearGradient>
                <linearGradient id="sg2" x1="0" y1="0" x2="1" y2="1">
                  <stop
                    offset="0%"
                    stopColor="#34d399"
                    stopOpacity="0.7"
                  ></stop>
                  <stop
                    offset="100%"
                    stopColor="#10b981"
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
                fill="#10b981"
                opacity="0.6"
              ></circle>
              <circle
                cx="736"
                cy="110"
                r="5"
                fill="#10b981"
                opacity="0.6"
              ></circle>
              <circle
                cx="164"
                cy="380"
                r="5"
                fill="#10b981"
                opacity="0.6"
              ></circle>
              <circle
                cx="736"
                cy="380"
                r="5"
                fill="#10b981"
                opacity="0.6"
              ></circle>
            </svg>
            <div className="step-item tl rv">
              <div className="step-circle">01</div>
              <div className="step-txt">
                <div className="step-lbl">Log In to Your Dashboard</div>
                <div className="step-desc">
                  Sign in as a TPO or institution admin. Your full placement
                  command centre is on screen — drives, employer requests,
                  student data, and offer pipeline at a glance.
                </div>
                <div className="step-time">⏱ Instant</div>
              </div>
            </div>
            <div className="step-item tr rv">
              <div className="step-circle">02</div>
              <div className="step-txt right">
                <div className="step-lbl">
                  See All Drives, Requests &amp; Student Data
                </div>
                <div className="step-desc">
                  Every incoming employer drive link, every hiring request, and
                  your full student database with eligibility status — all in
                  one unified, filterable view.
                </div>
                <div className="step-time">⏱ Real-time</div>
              </div>
            </div>
            <div className="step-item bl rv">
              <div className="step-circle">03</div>
              <div className="step-txt">
                <div className="step-lbl">
                  Manage Eligibility, Shortlists &amp; Interviews
                </div>
                <div className="step-desc">
                  Filter students by CGPA, branch, and batch. Generate
                  eligibility lists per drive. Schedule interviews. Notify
                  students — all from within the platform.
                </div>
                <div className="step-time">⏱ Automated</div>
              </div>
            </div>
            <div className="step-item br rv">
              <div className="step-circle">04</div>
              <div className="step-txt right">
                <div className="step-lbl">
                  Track Offers &amp; Generate Reports
                </div>
                <div className="step-desc">
                  Log every offer issued. Track acceptance status. Auto-generate
                  batch placement reports for NAAC submissions and college
                  management review.
                </div>
                <div className="step-time">⏱ One click</div>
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
                      <rect
                        x="2"
                        y="3"
                        width="20"
                        height="14"
                        rx="2"
                        ry="2"
                      ></rect>
                      <line x1="8" y1="21" x2="16" y2="21"></line>
                      <line x1="12" y1="17" x2="12" y2="21"></line>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>Missing Time-Sensitive Drive Opportunities</h4>
                    <p>
                      Employers post campus drives that reach some colleges
                      immediately and others weeks later through informal
                      networks. The Network Feed gives all TPOs simultaneous
                      visibility into drive postings.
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
                      <polyline points="21 8 21 21 3 21 3 8"></polyline>
                      <rect x="1" y="3" width="22" height="5"></rect>
                      <line x1="10" y1="12" x2="14" y2="12"></line>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>Staying Updated is a Part-Time Job</h4>
                    <p>
                      TPOs spend hours checking multiple job portals and company
                      websites to track employer hiring activity. The Network
                      Feed aggregates all relevant employer activity into one
                      curated stream.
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
                    <h4>No Peer Community for TPOs</h4>
                    <p>
                      Placement officers operate in isolation, with no
                      structured way to learn from peers. Follow peer TPOs,
                      share successes, and exchange best practices within a
                      professional community.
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
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14 2 14 8 20 8"></polyline>
                      <line x1="16" y1="13" x2="8" y2="13"></line>
                      <line x1="16" y1="17" x2="8" y2="17"></line>
                      <polyline points="10 9 9 9 8 9"></polyline>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>College Achievements Go Unnoticed</h4>
                    <p>
                      Great placement results rarely reach the wider employer
                      community. Posting placement milestones on the Network
                      Feed ensures recruiters see your achievements, building
                      reputation organically.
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
                  src="/landing/7691709.jpg"
                  alt="Feature KPI"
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
                  <i className="fi fi-rr-folder-open"></i>
                </div>
              </div>
              <div className="prob-title">
                No Central Tracking for All Drives
              </div>
              <div className="prob-desc">
                Active drives are tracked in Excel, pending drives are in email,
                completed drives are in someone's memory. No single source of
                truth exists.
              </div>
              <div className="prob-badge">No Issue</div>
            </div>
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">02</div>
                <div className="prob-ico">
                  <i className="fi fi-rr-envelope-download"></i>
                </div>
              </div>
              <div className="prob-title">
                Offer Letters Scattered Across Emails
              </div>
              <div className="prob-desc">
                Final offers are sent over email, WhatsApp, and portals.
                Tracking which students accepted which offer requires
                cross-referencing 6 different sources.
              </div>
              <div className="prob-badge">Offer Issue</div>
            </div>
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">03</div>
                <div className="prob-ico">
                  <i className="fi fi-rr-brain"></i>
                </div>
              </div>
              <div className="prob-title">
                Institutional Memory Dies With the TPO
              </div>
              <div className="prob-desc">
                When a placement officer leaves, every employer relationship,
                every past drive record, and every negotiated term walks out the
                door. Zero continuity.
              </div>
              <div className="prob-badge">Institutional Issue</div>
            </div>
            <div className="prob-card rv">
              <div className="prob-card-top">
                <div className="prob-num">04</div>
                <div className="prob-ico">
                  <i className="fi fi-rr-eye"></i>
                </div>
              </div>
              <div className="prob-title">Management Has No Visibility</div>
              <div className="prob-desc">
                College owners and principals want to know placement progress —
                but the TPO can only give a verbal update. No live data, no
                reports, no dashboard.
              </div>
              <div className="prob-badge">Management Issue</div>
            </div>
          </div>
        </div>
      </section>
      <section className="steps-sec">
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
                <linearGradient id="sg1-alt" x1="0" y1="0" x2="1" y2="0">
                  <stop
                    offset="0%"
                    stopColor="#10b981"
                    stopOpacity="0.7"
                  ></stop>
                  <stop
                    offset="100%"
                    stopColor="#34d399"
                    stopOpacity="0.7"
                  ></stop>
                </linearGradient>
                <linearGradient id="sg2-alt" x1="0" y1="0" x2="1" y2="1">
                  <stop
                    offset="0%"
                    stopColor="#34d399"
                    stopOpacity="0.7"
                  ></stop>
                  <stop
                    offset="100%"
                    stopColor="#10b981"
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
                fill="#10b981"
                opacity="0.6"
              ></circle>
              <circle
                cx="736"
                cy="110"
                r="5"
                fill="#10b981"
                opacity="0.6"
              ></circle>
              <circle
                cx="164"
                cy="380"
                r="5"
                fill="#10b981"
                opacity="0.6"
              ></circle>
              <circle
                cx="736"
                cy="380"
                r="5"
                fill="#10b981"
                opacity="0.6"
              ></circle>
            </svg>
            <div className="step-item tl rv">
              <div className="step-circle">01</div>
              <div className="step-txt">
                <div className="step-lbl">Log In to Your Dashboard</div>
                <div className="step-desc">
                  Sign in as a TPO or institution admin. Your full placement
                  command centre is on screen — drives, employer requests,
                  student data, and offer pipeline at a glance.
                </div>
                <div className="step-time">⏱ Instant</div>
              </div>
            </div>
            <div className="step-item tr rv">
              <div className="step-circle">02</div>
              <div className="step-txt right">
                <div className="step-lbl">
                  See All Drives, Requests &amp; Student Data
                </div>
                <div className="step-desc">
                  Every incoming employer drive link, every hiring request, and
                  your full student database with eligibility status — all in
                  one unified, filterable view.
                </div>
                <div className="step-time">⏱ Real-time</div>
              </div>
            </div>
            <div className="step-item bl rv">
              <div className="step-circle">03</div>
              <div className="step-txt">
                <div className="step-lbl">
                  Manage Eligibility, Shortlists &amp; Interviews
                </div>
                <div className="step-desc">
                  Filter students by CGPA, branch, and batch. Generate
                  eligibility lists per drive. Schedule interviews. Notify
                  students — all from within the platform.
                </div>
                <div className="step-time">⏱ Automated</div>
              </div>
            </div>
            <div className="step-item br rv">
              <div className="step-circle">04</div>
              <div className="step-txt right">
                <div className="step-lbl">
                  Track Offers &amp; Generate Reports
                </div>
                <div className="step-desc">
                  Log every offer issued. Track acceptance status. Auto-generate
                  batch placement reports for NAAC submissions and college
                  management review.
                </div>
                <div className="step-time">⏱ One click</div>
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
                      <rect
                        x="2"
                        y="3"
                        width="20"
                        height="14"
                        rx="2"
                        ry="2"
                      ></rect>
                      <line x1="8" y1="21" x2="16" y2="21"></line>
                      <line x1="12" y1="17" x2="12" y2="21"></line>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>Missing Time-Sensitive Drive Opportunities</h4>
                    <p>
                      Employers post campus drives that reach some colleges
                      immediately and others weeks later through informal
                      networks. The Network Feed gives all TPOs simultaneous
                      visibility into drive postings.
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
                      <polyline points="21 8 21 21 3 21 3 8"></polyline>
                      <rect x="1" y="3" width="22" height="5"></rect>
                      <line x1="10" y1="12" x2="14" y2="12"></line>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>Staying Updated is a Part-Time Job</h4>
                    <p>
                      TPOs spend hours checking multiple job portals and company
                      websites to track employer hiring activity. The Network
                      Feed aggregates all relevant employer activity into one
                      curated stream.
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
                    <h4>No Peer Community for TPOs</h4>
                    <p>
                      Placement officers operate in isolation, with no
                      structured way to learn from peers. Follow peer TPOs,
                      share successes, and exchange best practices within a
                      professional community.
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
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14 2 14 8 20 8"></polyline>
                      <line x1="16" y1="13" x2="8" y2="13"></line>
                      <line x1="16" y1="17" x2="8" y2="17"></line>
                      <polyline points="10 9 9 9 8 9"></polyline>
                    </svg>
                  </div>
                  <div className="gi-tx">
                    <h4>College Achievements Go Unnoticed</h4>
                    <p>
                      Great placement results rarely reach the wider employer
                      community. Posting placement milestones on the Network
                      Feed ensures recruiters see your achievements, building
                      reputation organically.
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
                  src="/landing/7691709.jpg"
                  alt="Feature Feed KPI"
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
              Stay Connected with the Placement Ecosystem
            </div>
            <div className="fcc-sub">
              View updates from recruiters, other TPOs, and industry partners
              instantly.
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
              Join the Network Feed →
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
