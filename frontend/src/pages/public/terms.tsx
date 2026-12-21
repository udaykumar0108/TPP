import { useState } from 'react'
export default function Terms() {
  const [tab, setTab] = useState(0)
  const [active, setActive] = useState('acceptance')
  return (
    <>
      <div className="tc-page">
        <div className="tc-layout">
          <aside className="tc-toc">
            <div className="tc-toc-inner">
              <div className="tc-toc-title">On this page</div>
              <a
                href="#acceptance"
                onClick={() => {
                  setActive('acceptance')
                  setTab(0)
                }}
                className={
                  active === 'acceptance' ? 'tc-toc-link active' : 'tc-toc-link'
                }
              >
                Acceptance of Terms
              </a>
              <a
                href="#about-platform"
                onClick={() => {
                  setActive('about-platform')
                  setTab(0)
                }}
                className={
                  active === 'about-platform'
                    ? 'tc-toc-link active'
                    : 'tc-toc-link'
                }
              >
                About the Platform
              </a>
              <a
                href="#employer-terms"
                onClick={() => {
                  setActive('employer-terms')
                  setTab(0)
                }}
                className={
                  active === 'employer-terms'
                    ? 'tc-toc-link active'
                    : 'tc-toc-link'
                }
              >
                Terms for Employers
              </a>
              <a
                href="#contact"
                onClick={() => {
                  setActive('contact')
                  setTab(0)
                }}
                className={
                  active === 'contact' ? 'tc-toc-link active' : 'tc-toc-link'
                }
              >
                Contact Us
              </a>
            </div>
          </aside>
          <div>
            <div className="tc-tabs">
              <button
                onClick={() => setTab(0)}
                aria-pressed={tab === 0}
                className={tab === 0 ? 'tc-tab active' : 'tc-tab'}
              >
                Full Terms
              </button>
              <button
                onClick={() => setTab(1)}
                aria-pressed={tab === 1}
                className={tab === 1 ? 'tc-tab active' : 'tc-tab'}
              >
                Colleges &amp; TPOs
              </button>
              <button
                onClick={() => setTab(2)}
                aria-pressed={tab === 2}
                className={tab === 2 ? 'tc-tab active' : 'tc-tab'}
              >
                Employers
              </button>
            </div>
            <section id="acceptance" className="tc-section">
              <div className="tc-section-header">
                <div className="tc-section-num">1</div>
                <h2>Acceptance of Terms</h2>
              </div>
              <div className="tc-content">
                <p>
                  By using TPOBridge, you confirm that you have read and agree
                  to be bound by these Terms.
                </p>
                <div className="tc-callout c-amber">
                  <div className="tc-callout-title">Important Notice</div>
                  <p>If you do not agree, do not use the platform.</p>
                </div>
              </div>
            </section>
            <section id="about-platform" className="tc-section">
              <div className="tc-section-header">
                <div className="tc-section-num">2</div>
                <h2>About the Platform</h2>
              </div>
              <div className="tc-content">
                <div className="tc-def">
                  <div className="tc-def-term">&quot;Platform&quot;</div>
                  <div className="tc-def-meaning">
                    The TPOBridge web application and related services.
                  </div>
                </div>
                <div className="tc-def">
                  <div className="tc-def-term">&quot;Verified Badge&quot;</div>
                  <div className="tc-def-meaning">
                    KYC status granted to educational institutions.
                  </div>
                </div>
              </div>
            </section>
            <section
              id="employer-terms"
              hidden={tab === 1}
              className="tc-section"
            >
              <div className="tc-section-header">
                <div className="tc-section-num">5</div>
                <h2>Terms for Employers</h2>
              </div>
              <span className="tc-badge badge-e">
                Employers &amp; Recruiters
              </span>
              <div className="tc-content">
                <div className="tc-callout c-teal">
                  <div className="tc-callout-title">Always Free</div>
                  <p>
                    TPOBridge is currently free for employers to connect and
                    post drives.
                  </p>
                </div>
                <p>
                  Employers must represent legitimate companies and post genuine
                  job openings.
                </p>
              </div>
            </section>
            <section id="contact" className="tc-section">
              <div className="tc-section-header">
                <div className="tc-section-num">16</div>
                <h2>Contact Us</h2>
              </div>
              <div className="tc-content">
                <div className="tc-contact-card">
                  <h3>Bend Reality Mentors PVT LTD</h3>
                  <div className="tc-contact-item">
                    <span className="tc-ci-label">Email</span>
                    <span className="tc-ci-val">
                      <a href="mailto:hello@tpobridge.com">
                        hello@tpobridge.com
                      </a>
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  )
}
