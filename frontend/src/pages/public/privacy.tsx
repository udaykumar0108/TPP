import { useState } from 'react'
export default function Privacy() {
  const [tab, setTab] = useState(0)
  const [active, setActive] = useState('overview')
  return (
    <>
      <div className="pp-page">
        <p className="hub-date">Last updated: March 2026</p>
        <div className="pp-layout">
          <aside className="pp-toc">
            <div className="pp-toc-inner">
              <div className="pp-toc-title">On this page</div>
              <a
                href="#overview"
                onClick={() => {
                  setActive('overview')
                  setTab(0)
                }}
                className={
                  active === 'overview' ? 'pp-toc-link active' : 'pp-toc-link'
                }
              >
                Overview
              </a>
              <a
                href="#who-we-are"
                onClick={() => {
                  setActive('who-we-are')
                  setTab(0)
                }}
                className={
                  active === 'who-we-are' ? 'pp-toc-link active' : 'pp-toc-link'
                }
              >
                Who We Are
              </a>
              <a
                href="#college-tpo"
                onClick={() => {
                  setActive('college-tpo')
                  setTab(0)
                }}
                className={
                  active === 'college-tpo'
                    ? 'pp-toc-link active'
                    : 'pp-toc-link'
                }
              >
                For Colleges &amp; TPOs
              </a>
              <a
                href="#employer"
                onClick={() => {
                  setActive('employer')
                  setTab(0)
                }}
                className={
                  active === 'employer' ? 'pp-toc-link active' : 'pp-toc-link'
                }
              >
                For Employers &amp; Recruiters
              </a>
              <a
                href="#common"
                onClick={() => {
                  setActive('common')
                  setTab(0)
                }}
                className={
                  active === 'common' ? 'pp-toc-link active' : 'pp-toc-link'
                }
              >
                Common Data Practices
              </a>
              <a
                href="#contact"
                onClick={() => {
                  setActive('contact')
                  setTab(0)
                }}
                className={
                  active === 'contact' ? 'pp-toc-link active' : 'pp-toc-link'
                }
              >
                Contact Us
              </a>
            </div>
          </aside>
          <div>
            <div className="pp-tabs">
              <button
                onClick={() => setTab(0)}
                aria-pressed={tab === 0}
                className={tab === 0 ? 'pp-tab active' : 'pp-tab'}
              >
                Full Policy
              </button>
              <button
                onClick={() => setTab(1)}
                aria-pressed={tab === 1}
                className={tab === 1 ? 'pp-tab active' : 'pp-tab'}
              >
                Colleges &amp; TPOs
              </button>
              <button
                onClick={() => setTab(2)}
                aria-pressed={tab === 2}
                className={tab === 2 ? 'pp-tab active' : 'pp-tab'}
              >
                Employers &amp; Recruiters
              </button>
            </div>
            <section id="overview" className="pp-section">
              <div className="pp-section-header">
                <div className="pp-section-num">1</div>
                <h2>Overview</h2>
              </div>
              <div className="pp-content">
                <p>
                  This Privacy Policy describes how{' '}
                  <strong>Bend Reality Mentors PVT LTD</strong>, operating the
                  platform <strong>TPOBridge</strong>, collects, uses, stores,
                  and protects information you provide when using our services.
                </p>
                <p>
                  TPOBridge is a campus placement infrastructure platform
                  serving educational institutions and employers. This policy
                  identifies where practices differ between these groups.
                </p>
                <div className="pp-callout callout-blue">
                  <div className="pp-callout-title">
                    By using TPOBridge, you agree to this policy.
                  </div>
                  <p>
                    If you do not agree, please discontinue use and contact us
                    to request data deletion.
                  </p>
                </div>
              </div>
            </section>
            <section id="who-we-are" className="pp-section">
              <div className="pp-section-header">
                <div className="pp-section-num">2</div>
                <h2>Who We Are</h2>
              </div>
              <div className="pp-content">
                <table className="pp-table">
                  <tbody>
                    <tr>
                      <td>Legal Entity</td>
                      <td>Bend Reality Mentors PVT LTD</td>
                    </tr>
                    <tr>
                      <td>Brand Name</td>
                      <td>TPOBridge</td>
                    </tr>
                    <tr>
                      <td>Address</td>
                      <td>
                        E1, Beech, Manyata Embassy Park, Nagawara, Bengaluru,
                        Karnataka 560045, India
                      </td>
                    </tr>
                    <tr>
                      <td>Email</td>
                      <td>
                        <a href="mailto:hello@tpobridge.com">
                          hello@tpobridge.com
                        </a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
            <section id="college-tpo" hidden={tab === 2} className="pp-section">
              <div className="pp-section-header">
                <div className="pp-section-num">3</div>
                <h2>For Colleges &amp; TPOs</h2>
              </div>
              <span className="pp-audience-badge badge-college">
                For Colleges &amp; TPOs
              </span>
              <div className="pp-content">
                <h3>What we collect</h3>
                <p>
                  Institutional data, KYC documents, placement records, and
                  dashboard usage metrics.
                </p>
                <div className="pp-callout callout-blue">
                  <div className="pp-callout-title">Public Profile Control</div>
                  <p>
                    You control which placement highlights are visible to
                    employers on your public page.
                  </p>
                </div>
              </div>
            </section>
            <section id="employer" hidden={tab === 1} className="pp-section">
              <div className="pp-section-header">
                <div className="pp-section-num">4</div>
                <h2>For Employers &amp; Recruiters</h2>
              </div>
              <span className="pp-audience-badge badge-employer">
                For Employers &amp; Recruiters
              </span>
              <div className="pp-content">
                <div className="pp-callout callout-teal">
                  <div className="pp-callout-title">Free for Employers</div>
                  <p>
                    Employer accounts and core recruitment features are free of
                    charge.
                  </p>
                </div>
                <h3>Hiring Activity</h3>
                <p>
                  We collect data on job postings, drive results, and
                  communication with colleges.
                </p>
              </div>
            </section>
            <section id="common" className="pp-section">
              <div className="pp-section-header">
                <div className="pp-section-num">5</div>
                <h2>Common Data Practices</h2>
              </div>
              <span className="pp-audience-badge badge-both">All Users</span>
              <div className="pp-content">
                <h3>Data Sharing</h3>
                <p>
                  We do not sell your personal data. Sharing occurs between
                  institutions and employers only as necessary for recruitment
                  outcomes.
                </p>
              </div>
            </section>
            <section id="contact" className="pp-section">
              <div className="pp-section-header">
                <div className="pp-section-num">13</div>
                <h2>Contact Us</h2>
              </div>
              <div className="pp-content">
                <div className="pp-contact-card">
                  <h3>Bend Reality Mentors PVT LTD</h3>
                  <div className="pp-contact-items">
                    <div className="pp-contact-item">
                      <span className="pp-contact-label">Email</span>
                      <span className="pp-contact-val">
                        <a href="mailto:hello@tpobridge.com">
                          hello@tpobridge.com
                        </a>
                      </span>
                    </div>
                    <div className="pp-contact-item">
                      <span className="pp-contact-label">Address</span>
                      <span className="pp-contact-val">
                        E1, Beech, Manyata Embassy Park, Nagawara, Bengaluru,
                        Karnataka 560045, India
                      </span>
                    </div>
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
