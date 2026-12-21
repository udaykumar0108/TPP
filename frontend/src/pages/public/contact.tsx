import { useState, type FormEvent } from 'react'
import { requestJson } from '../../api/client'
export default function Contact() {
  const [role, setRole] = useState(0)
  const [status, setStatus] = useState<'idle' | 'sending' | 'saved' | 'error'>(
    'idle',
  )
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending' || status === 'saved') return
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    setStatus('sending')
    try {
      await requestJson('/api/contact', {
        method: 'POST',
        auth: false,
        body: { ...fields, role: ['employer', 'college', 'other'][role] },
      })
      form.reset()
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }
  return (
    <>
      <div className="contact-hero">
        <div className="ch-left">
          <div className="ch-glow-b"></div>
          <div className="chl-top">
            <h2 className="chl-h1">Talk to our team</h2>
            <p className="chl-sub">
              Send us a message and we'll get your questions answered as soon as
              possible. <strong>No wait queues, no bots</strong> — a real person
              replies within 4 hours.
            </p>
            <div
              className="chl-quick"
              style={{ position: 'relative', zIndex: 10 }}
            >
              <a className="chl-quick-btn" type="button" href="#contactForm">
                <i className="fi fi-rr-envelope"></i> Send a Message
              </a>
              <a href="tel:+918019688414" className="chl-quick-btn">
                <i className="fi fi-rr-phone-call"></i> Call Us
              </a>
            </div>
            <div className="chl-info">
              <div className="chl-info-item">
                <div className="chl-info-ico p">
                  <i className="fi fi-rr-envelope"></i>
                </div>
                <div>
                  <div className="chl-info-label">General Inquiries</div>
                  <a className="chl-info-val" href="mailto:hello@tpobridge.com">
                    hello@tpobridge.com
                  </a>
                  <div className="chl-info-sub">
                    Reach us for anything — we read every email
                  </div>
                </div>
              </div>
              <div className="chl-info-item">
                <div className="chl-info-ico g">
                  <i className="fi fi-rr-graduation-cap"></i>
                </div>
                <div>
                  <div className="chl-info-label">College Support</div>
                  <a
                    className="chl-info-val"
                    href="mailto:colleges@tpobridge.com"
                  >
                    colleges@tpobridge.com
                  </a>
                  <div className="chl-info-sub">
                    College TPO onboarding &amp; support
                  </div>
                </div>
              </div>
              <div className="chl-info-item">
                <div className="chl-info-ico b">
                  <i className="fi fi-rr-building"></i>
                </div>
                <div>
                  <div className="chl-info-label">Employer Support</div>
                  <a
                    className="chl-info-val"
                    href="mailto:employers@tpobridge.com"
                  >
                    employers@tpobridge.com
                  </a>
                  <div className="chl-info-sub">
                    Hiring queries &amp; account support
                  </div>
                </div>
              </div>
              <div className="chl-info-item">
                <div className="chl-info-ico o">
                  <i className="fi fi-rr-phone-call"></i>
                </div>
                <div>
                  <div className="chl-info-label">
                    Phone — Mon to Sat, 10AM–6PM
                  </div>
                  <a className="chl-info-val" href="tel:+918019688414">
                    +91 80196 88414
                  </a>
                  <div className="chl-info-sub">
                    Avg. wait time: under 2 minutes
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="ch-right" id="contactForm">
          <div className="chr-header">
            <img
              src="/landing/interview.jpg"
              alt="Candidate Interview"
              style={{
                width: '100%',
                height: '200px',
                objectFit: 'cover',
                borderRadius: '16px',
                marginBottom: '24px',
              }}
            />
            <h2 className="chr-title">
              Get in touch with
              <br />
              our team today
            </h2>
            <p className="chr-sub">
              Fill in your details below and we'll connect you with the right
              person within 4 hours.
            </p>
          </div>
          <div
            className="role-tabs"
            id="roleTabs"
            style={{ position: 'relative', zIndex: 10 }}
          >
            <button
              aria-pressed={role === 0}
              onClick={() => setRole(0)}
              className={role === 0 ? 'role-tab active' : 'role-tab'}
              type="button"
            >
              <span className="role-tab-ico">
                <i className="fi fi-rr-building"></i>
              </span>
              <div>
                <div>Employer</div>
                <span className="role-tab-lbl">I want to hire from campus</span>
              </div>
            </button>
            <button
              aria-pressed={role === 1}
              onClick={() => setRole(1)}
              className={role === 1 ? 'role-tab active' : 'role-tab'}
              type="button"
            >
              <span className="role-tab-ico">
                <i className="fi fi-rr-graduation-cap"></i>
              </span>
              <div>
                <div>College TPO</div>
                <span className="role-tab-lbl">I manage placements</span>
              </div>
            </button>
            <button
              aria-pressed={role === 2}
              onClick={() => setRole(2)}
              className={role === 2 ? 'role-tab active' : 'role-tab'}
              type="button"
            >
              <span className="role-tab-ico">
                <i className="fi fi-rr-comment"></i>
              </span>
              <div>
                <div>Other</div>
                <span className="role-tab-lbl">General inquiry</span>
              </div>
            </button>
          </div>
          <form
            id="mainContactForm"
            onSubmit={submit}
            onChange={() => setStatus('idle')}
          >
            <div className="form-section">
              <div className="form-section-title">Personal Information</div>
              <div className="form-grid">
                <div className="fg-row">
                  <label htmlFor="fname">First name*</label>
                  <input
                    type="text"
                    name="fname"
                    id="fname"
                    placeholder="Rahul"
                    required
                  />
                </div>
                <div className="fg-row">
                  <label htmlFor="lname">Last name*</label>
                  <input
                    type="text"
                    name="lname"
                    id="lname"
                    placeholder="Mehta"
                    required
                  />
                </div>
              </div>
              <div className="form-grid full">
                <div className="fg-row">
                  <label htmlFor="email">Email address*</label>
                  <input
                    type="email"
                    name="email"
                    id="email"
                    placeholder="rahul@company.com"
                    required
                  />
                </div>
              </div>
              <div className="form-grid full">
                <div className="fg-row">
                  <label htmlFor="phone">Phone number</label>
                  <input
                    type="tel"
                    name="phone"
                    id="phone"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>
            </div>
            {role === 0 && (
              <div className="form-section" id="roleFields">
                <div className="form-section-title" id="roleFieldsTitle">
                  Employer Details
                </div>
                <div id="employerFields">
                  <div className="form-grid">
                    <div className="fg-row">
                      <label htmlFor="company">Company name*</label>
                      <input
                        type="text"
                        name="company"
                        id="company"
                        placeholder="TechCorp India Pvt. Ltd."
                        required
                      />
                    </div>
                    <div className="fg-row">
                      <label htmlFor="industry">Industry</label>
                      <select defaultValue="" name="industry" id="industry">
                        <option value="" disabled hidden>
                          Select industry
                        </option>
                        <option>Information Technology</option>
                        <option>Banking &amp; Finance</option>
                        <option>Manufacturing</option>
                        <option>Consulting</option>
                        <option>FMCG &amp; Retail</option>
                        <option>Healthcare</option>
                        <option>Other</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-grid full">
                    <div className="fg-row">
                      <label htmlFor="contactTime">
                        Best time to contact you
                      </label>
                      <select
                        defaultValue=""
                        name="contactTime"
                        id="contactTime"
                      >
                        <option value="" disabled hidden>
                          Select preferred time
                        </option>
                        <option>Morning (9AM – 12PM)</option>
                        <option>Afternoon (12PM – 3PM)</option>
                        <option>Evening (3PM – 6PM)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {role === 1 && (
              <div className="form-section" id="roleFields">
                <div className="form-section-title" id="roleFieldsTitle">
                  College Details
                </div>
                <div id="collegeFields">
                  <div className="form-grid">
                    <div className="fg-row">
                      <label htmlFor="college">
                        College / Institution name*
                      </label>
                      <input
                        type="text"
                        name="college"
                        id="college"
                        placeholder="VJTI Mumbai"
                        required
                      />
                    </div>
                    <div className="fg-row">
                      <label htmlFor="instType">Institution type</label>
                      <select defaultValue="" name="instType" id="instType">
                        <option value="" disabled hidden>
                          Select type
                        </option>
                        <option>Engineering &amp; Tech</option>
                        <option>MBA &amp; Management</option>
                        <option>Polytechnic &amp; Diploma</option>
                        <option>Arts, Science &amp; Commerce</option>
                        <option>Law College</option>
                        <option>Pharmacy</option>
                        <option>Nursing</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-grid">
                    <div className="fg-row">
                      <label htmlFor="batchSize">Student batch size</label>
                      <select defaultValue="" name="batchSize" id="batchSize">
                        <option value="" disabled hidden>
                          Select size
                        </option>
                        <option>Under 100</option>
                        <option>100 – 300</option>
                        <option>300 – 600</option>
                        <option>600+</option>
                      </select>
                    </div>
                    <div className="fg-row">
                      <label htmlFor="tpoRole">Your role</label>
                      <select defaultValue="" name="tpoRole" id="tpoRole">
                        <option value="" disabled hidden>
                          Select role
                        </option>
                        <option>Placement Officer (TPO)</option>
                        <option>HOD / Department Head</option>
                        <option>Principal / Director</option>
                        <option>College Owner / Management</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {role === 2 && (
              <div className="form-section" id="roleFields">
                <div className="form-section-title" id="roleFieldsTitle">
                  Other Details
                </div>
                <div id="otherFields">
                  <div className="form-grid full">
                    <div className="fg-row">
                      <label htmlFor="prefContact">
                        What's your preferred method of contact?
                      </label>
                      <select
                        defaultValue=""
                        name="prefContact"
                        id="prefContact"
                      >
                        <option value="" disabled hidden>
                          Select preference
                        </option>
                        <option>Email reply</option>
                        <option>Phone call</option>
                        <option>WhatsApp</option>
                        <option>Video call (Google Meet / Zoom)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div className="form-section">
              <div className="form-section-title">Your Message</div>
              <div className="form-grid full">
                <div className="fg-row">
                  <label htmlFor="message">
                    Do you have any additional information?
                  </label>
                  <textarea
                    name="message"
                    id="message"
                    placeholder="Tell us more about what you're looking for. The more detail, the better we can help..."
                    rows={4}
                    maxLength={4000}
                  ></textarea>
                </div>
              </div>
            </div>
            <div
              className="form-submit-wrap"
              style={{ position: 'relative', zIndex: 10, marginTop: '20px' }}
            >
              <button
                className="btn btn-blue"
                type="submit"
                id="submitBtn"
                disabled={status === 'sending' || status === 'saved'}
                style={{
                  width: '100%',
                  padding: '14px',
                  fontSize: '16px',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  borderRadius: '8px',
                  fontWeight: '600',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s',
                }}
              >
                <span id="submitTxt">
                  {status === 'sending'
                    ? 'Submitting…'
                    : status === 'saved'
                      ? 'Message received'
                      : 'Submit your message'}
                </span>
                <span id="submitArrow" style={{ marginLeft: '8px' }}>
                  →
                </span>
              </button>
              <p className="form-note">
                By submitting you agree to our <a href="/?page=terms">Terms</a>{' '}
                &amp; <a href="/?page=privacy">Privacy Policy</a>. We never
                share your data with third parties.
              </p>
            </div>
            <p role="status">
              {status === 'error'
                ? 'We couldn’t save your message. Check your details and try again.'
                : status === 'saved'
                  ? 'Thank you. Your message has been saved.'
                  : ''}
            </p>
          </form>
        </div>
      </div>
      <div className="contact-info-strip">
        <div className="wrap">
          <div className="cis-grid">
            <div className="cis-card rv">
              <div className="cis-ico">
                <i className="fi fi-rr-envelope"></i>
              </div>
              <div>
                <div className="cis-lbl">General</div>
                <div className="cis-val">hello@tpobridge.com</div>
                <div className="cis-sub">We read every email</div>
              </div>
            </div>
            <div className="cis-card rv d1">
              <div className="cis-ico">
                <i className="fi fi-rr-graduation-cap"></i>
              </div>
              <div>
                <div className="cis-lbl">Colleges</div>
                <div className="cis-val">colleges@tpobridge.com</div>
                <div className="cis-sub">TPO onboarding &amp; support</div>
              </div>
            </div>
            <div className="cis-card rv d2">
              <div className="cis-ico">
                <i className="fi fi-rr-building"></i>
              </div>
              <div>
                <div className="cis-lbl">Employers</div>
                <div className="cis-val">employers@tpobridge.com</div>
                <div className="cis-sub">Hiring support</div>
              </div>
            </div>
            <div className="cis-card rv d3">
              <div className="cis-ico">
                <i className="fi fi-rr-phone-call"></i>
              </div>
              <div>
                <div className="cis-lbl">Phone (Mon–Sat 10–6)</div>
                <div className="cis-val">+91 80196 88414</div>
                <div className="cis-sub">&lt;2 min avg wait</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <section className="cta-strip">
        <div className="wrap">
          <div className="ctas-inner rv-scale">
            <div className="ctas-content">
              <h2>
                Ready to transform
                <br />
                <span>campus placements?</span>
              </h2>
              <p>
                Join colleges and 200+ employers already on India's #1 campus
                hiring platform — completely free.
              </p>
              <div className="ctas-btns">
                <a className="ctas-btn-p" href="/tpo/register">
                  <i className="fi fi-rr-graduation-cap"></i> Join as College
                  TPO
                </a>
                <a className="ctas-btn-p" href="/hr/register">
                  <i className="fi fi-rr-building"></i> Sign Up as Employer
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
