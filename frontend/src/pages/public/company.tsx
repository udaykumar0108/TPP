export default function Company() {
  return (
    <>
      <div className="page">
        <h2 className="hub-section-heading">Inside TPO Bridge</h2>
        <div className="nav-cards">
          <a
            className="ncard ncard-1"
            data-delay="0"
            style={{ cursor: 'pointer' }}
            href="/?page=who"
          >
            <div className="ncard-top">
              <div className="ncard-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="7" height="7" rx="1"></rect>
                  <rect x="14" y="3" width="7" height="7" rx="1"></rect>
                  <rect x="3" y="14" width="7" height="7" rx="1"></rect>
                  <rect x="14" y="14" width="7" height="7" rx="1"></rect>
                </svg>
              </div>
              <div className="ncard-arrow">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7 17L17 7"></path>
                  <path d="M7 7h10v10"></path>
                </svg>
              </div>
            </div>
            <div className="ncard-num">01 — Identity</div>
            <div className="ncard-title">Who we are</div>
            <div className="ncard-desc">
              A founding team of engineers, ex-TPOs and product designers
              building the rails for campus hiring in India.
            </div>
            <span className="ncard-link">
              Learn more
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14"></path>
                <path d="m12 5 7 7-7 7"></path>
              </svg>
            </span>
          </a>
          <a
            className="ncard ncard-2"
            data-delay="100"
            style={{ cursor: 'pointer' }}
            href="/?page=what"
          >
            <div className="ncard-top">
              <div className="ncard-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                </svg>
              </div>
              <div className="ncard-arrow">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7 17L17 7"></path>
                  <path d="M7 7h10v10"></path>
                </svg>
              </div>
            </div>
            <div className="ncard-num">02 — Product</div>
            <div className="ncard-title">What we do</div>
            <div className="ncard-desc">
              One platform that replaces spreadsheets, email threads and forms
              with a single, audited placement workflow.
            </div>
            <span className="ncard-link">
              Learn more
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14"></path>
                <path d="m12 5 7 7-7 7"></path>
              </svg>
            </span>
          </a>
          <a
            className="ncard ncard-3"
            data-delay="200"
            style={{ cursor: 'pointer' }}
            href="/?page=vision"
          >
            <div className="ncard-top">
              <div className="ncard-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="2" y1="12" x2="22" y2="12"></line>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                </svg>
              </div>
              <div className="ncard-arrow">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7 17L17 7"></path>
                  <path d="M7 7h10v10"></path>
                </svg>
              </div>
            </div>
            <div className="ncard-num">03 — Direction</div>
            <div className="ncard-title">Vision &amp; mission</div>
            <div className="ncard-desc">
              Make placement infrastructure permanently free, transparent and
              data-driven for every institution in India.
            </div>
            <span className="ncard-link">
              Learn more
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14"></path>
                <path d="m12 5 7 7-7 7"></path>
              </svg>
            </span>
          </a>
        </div>
        <div className="quote-wrap">
          <div className="quote-block" id="quoteBlock">
            <div className="quote-mark">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M11.192 15.757c0-.88-.23-1.618-.69-2.217-.326-.412-.768-.683-1.327-.812-.55-.128-1.07-.137-1.54-.028-.16-.95.1-1.95.78-3 .53-.82 1.24-1.52 2.13-2.1-.47-.28-.93-.31-1.36-.09-1.4.69-2.58 1.83-3.53 3.43-1.04 1.73-1.43 3.47-1.16 5.23.27 1.76 1.05 3.13 2.35 4.11 1.3.98 2.72 1.28 4.27.89.34-.08.64-.22.9-.41.67-.5 1.09-1.2 1.24-2.11.07-.45.1-.87.1-1.24l-.15.36zm9.386 0c0-.88-.23-1.618-.69-2.217-.326-.42-.77-.692-1.327-.812-.55-.128-1.07-.137-1.54-.028-.16-.95.1-1.95.78-3 .53-.82 1.24-1.52 2.13-2.1-.47-.28-.93-.31-1.36-.09-1.4.69-2.58 1.83-3.53 3.43-1.04 1.73-1.43 3.47-1.16 5.23.27 1.76 1.05 3.13 2.35 4.11 1.3.98 2.72 1.28 4.27.89.34-.08.64-.22.9-.41.67-.5 1.09-1.2 1.24-2.11.07-.45.1-.87.1-1.24l-.15.36z"></path>
              </svg>
            </div>
            <p className="quote-text">
              &quot;We build systems, not gimmicks. TPO Bridge is the
              infrastructure that makes hiring permanently free and data-driven
              for every institution in India.&quot;
            </p>
            <div className="quote-attribution">
              <span className="attr-line"></span>
              <span className="attr-icon">🌉</span>TPO Bridge
              <span className="attr-line"></span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
