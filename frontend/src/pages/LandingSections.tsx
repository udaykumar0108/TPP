import { useEffect, useRef, useState } from 'react'
import {
  About,
  Capabilities,
  CollegeBenefits,
  EmployerBenefits,
} from './PlacementDetails'
import { RecruiterFlows } from './RecruiterFlows'
import { tools, features, institutions } from './landingContent'
import './LandingSections.css'

const toolPages = [
  'campus',
  'outbound',
  'dashboard',
  'dashboard',
  'feed',
  'feed',
  'colleges',
  'institutions',
  'colleges',
]
function ToolCarousel() {
  const track = useRef<HTMLDivElement>(null)
  const start = useRef<number | null>(null)
  const [index, setIndex] = useState(0)
  const [layout, setLayout] = useState({ step: 300, last: 0 })
  useEffect(() => {
    const row = track.current!
    const observer = new ResizeObserver(() => {
      const step =
        row.children[1].getBoundingClientRect().x -
        row.children[0].getBoundingClientRect().x
      const visible = Math.max(1, Math.floor((row.clientWidth + 12) / step))
      const last = Math.max(0, tools.length - visible)
      setLayout({ step, last })
      setIndex((i) => Math.min(i, last))
    })
    observer.observe(row)
    observer.observe(row.children[0])
    return () => observer.disconnect()
  }, [])
  function move(delta: number) {
    setIndex((i) => Math.min(layout.last, Math.max(0, i + delta)))
  }
  return (
    <section
      className="hl-infographic-sec"
      aria-label="Platform tools"
      aria-roledescription="carousel"
    >
      <div className="wrap">
        <div className="hl-infographic-hd rv">
          <h2>Tools for campus placements</h2>
          <p>
            Explore tools for scheduling drives, managing applications and
            tracking offers.
          </p>
        </div>
        <div
          className="hl-infog-carousel-wrap rv"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') move(1)
            if (e.key === 'ArrowLeft') move(-1)
          }}
        >
          <div
            className="hl-infog-outer"
            onTouchStart={(e) => {
              start.current = e.touches[0].clientX
            }}
            onTouchEnd={(e) => {
              if (start.current === null) return
              const distance = start.current - e.changedTouches[0].clientX
              if (Math.abs(distance) > 44) move(Math.sign(distance))
              start.current = null
            }}
          >
            <div
              className="hl-infog-grid"
              ref={track}
              style={{
                transform: 'translateX(-' + index * layout.step + 'px)',
              }}
            >
              {tools.map(([icon, name, text, stat], i) => (
                <a
                  className="hl-infog-card"
                  key={name}
                  href={'/?page=' + toolPages[i]}
                  onFocus={(event) => {
                    if (event.currentTarget.matches(':focus-visible')) {
                      setIndex(Math.min(i, layout.last))
                    }
                  }}
                >
                  <div className="hl-infog-pill" />
                  <div className="hl-infog-num">OPTION 0{i + 1}</div>
                  <div className="hl-infog-ico">
                    <i className={icon} />
                  </div>
                  <div className="hl-infog-body">
                    <div className="hl-infog-title">{name}</div>
                    <p className="hl-infog-desc">{text}</p>
                  </div>
                  <div className="hl-infog-foot">
                    <span className="hl-infog-stat">{stat}</span>
                    <div className="hl-infog-arr">
                      <i className="fi fi-rr-arrow-right" />
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
          <div className="hl-infog-nav">
            <button
              className="car-arrow"
              disabled={index === 0}
              aria-label="Previous"
              onClick={() => move(-1)}
            >
              ‹
            </button>
            <div className="hl-infog-dots">
              {Array.from({ length: layout.last + 1 }, (_, i) => (
                <button
                  className="hl-infog-dot"
                  aria-label={'Show ' + tools[i][1]}
                  aria-pressed={i === index}
                  key={i}
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
            <button
              className="car-arrow"
              disabled={index === layout.last}
              aria-label="Next"
              onClick={() => move(1)}
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function FeatureGrid() {
  const [role, setRole] = useState(0)
  const visible =
    role === 0
      ? features
      : role === 1
        ? features.slice(6)
        : features.slice(0, 6)
  return (
    <section className="feat-sec t-all" id="featSec">
      <div className="wrap">
        <div className="sh rv">
          <span className="tag tg-blue">Platform Features</span>
          <h2>
            One Platform.{' '}
            <span style={{ color: 'var(--blue)' }}>Every Feature.</span>
          </h2>
          <p>Filter by role to explore the features built for you.</p>
        </div>
        <div className="feat-tab-bar">
          <div className="feat-tabs">
            {['All Features', 'Employers', 'Colleges'].map((name, i) => (
              <button
                key={name}
                aria-pressed={i === role}
                onClick={() => setRole(i)}
              >
                {i > 0 && (
                  <i
                    className={
                      i === 1 ? 'fi fi-rr-building' : 'fi fi-rr-graduation-cap'
                    }
                  />
                )}
                {name}
              </button>
            ))}
          </div>
          <div className="feat-active-label" aria-live="polite">
            {
              ['Showing all features', 'Employer features', 'College features'][
                role
              ]
            }
          </div>
        </div>
        <div className="fg-wrap">
          <div className="fg on" key={role}>
            {visible.map(([icon, name, text, page]) => (
              <a key={name} href={'/?page=' + page}>
                <div>
                  <i className={icon} />
                </div>
                <h4>{name}</h4>
                <p>{text}</p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function Institutions() {
  return (
    <section className="inst-sec" id="inst-sec">
      <div className="wrap">
        <div className="sh center rv">
          <span className="tag tg-blue">Institutions We Serve</span>
          <h2>
            Built for every type of{' '}
            <span style={{ color: 'var(--purple)' }}>Indian college</span>
          </h2>
          <p>
            From tier-1 engineering campuses to regional nursing colleges — TPO
            Bridge adapts to your placement workflow.
          </p>
        </div>
        <div className="inst-grid rv">
          {institutions.map(([icon, name, courses, id]) => (
            <a className="inst-card" key={id} href={'/?page=' + id}>
              <div className="inst-ic">
                <i className={icon} />
              </div>
              <div>
                <div className="inst-tx">{name}</div>
                <div className="inst-sub">{courses}</div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function LandingSections() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const target = entry.target
          target.classList.add('on')
          target
            .querySelectorAll('.cfl-visual,.cfl-text')
            .forEach((el) => el.classList.add('slide-in'))
          observer.unobserve(target)
        }
      },
      { threshold: 0.06 },
    )
    root
      .current!.querySelectorAll('.rv,.rv-left,.rv-right,.cfl-item')
      .forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
  return (
    <div className="bridge-lower" ref={root}>
      <ToolCarousel />
      <RecruiterFlows />
      <Capabilities />
      <CollegeBenefits />
      <EmployerBenefits />
      <FeatureGrid />
      <Institutions />
      <About />
    </div>
  )
}
