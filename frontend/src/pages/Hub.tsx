import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Grip,
  HelpCircle,
  Layers,
  Link2,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  Phone,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react'
import { menus } from './navigation'
import './Landing.css'
import './Hub.css'
import type { ReactNode } from 'react'

const shortcuts = [
  ['Platform overview', '/?page=platform'],
  ['Explore resources', '/#resources'],
  ['Have your say', '/#feedback'],
  ['HR forms', '/#forms'],
  ['Meet the team', '/#team'],
  ['Contact us', '/?page=contact'],
  ['Log in', '/login'],
  ['Sign up', '/register'],
]
const forms = [
  ['Student Registration', '/student/register'],
  ['College Registration', '/tpo/register'],
  ['Employer Registration', '/hr/register'],
  ['Training Providers', '/provider/register'],
  ['Support Requests', '/?page=contact'],
  ['Email Verification', '/verify-email'],
]
const cards = [
  ['Discover What Makes Our Network Unique', '/?page=company'],
  ['Make the Most of Your Employer Profile', '/?page=employers'],
  ['Explore Training and Placement Tools', '/?page=platform'],
  ['Take the Next Step in Your Career Journey', '/student/register'],
  ['Find Your College Placement Resources', '/?page=institutions'],
  ['Plan Your Next Campus Drive', '/?page=campus'],
  ['Connect With Employers Across India', '/?page=feed'],
]
const searchItems = [
  ...shortcuts,
  ...forms,
  ...Object.values(menus)
    .flat()
    .map((m) => [m.text, m.href, m.description]),
  ['Privacy Policy', '/?page=privacy'],
  ['Terms & Conditions', '/?page=terms'],
]
export function HubHeader({
  children,
  photo,
}: {
  children?: ReactNode
  photo?: string
}) {
  const [panel, setPanel] = useState('')
  const [mobile, setMobile] = useState(false)
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState(false)
  const container = useRef<HTMLElement>(null)
  function close() {
    setPanel('')
    setMobile(false)
  }
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!container.current?.contains(e.target as Node)) close()
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  const matches = searchItems
    .filter((item) =>
      item.join(' ').toLowerCase().includes(query.trim().toLowerCase()),
    )
    .slice(0, 8)
  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.prompt('Copy this link', window.location.href)
    }
  }
  return (
    <header ref={container}>
      <div className="hub-toolbar">
        <button
          aria-label="Quick links"
          aria-expanded={panel === 'apps'}
          onClick={() => setPanel(panel === 'apps' ? '' : 'apps')}
        >
          <Grip size={18} />
        </button>
        <a href="/" className="hub-wordmark">
          TPO Bridge
        </a>
        {panel === 'apps' && (
          <div className="hub-pop hub-launcher">
            {shortcuts.map(([name, url]) => (
              <a key={url} href={url} onClick={close}>
                {name}
              </a>
            ))}
          </div>
        )}
        <div
          className="hub-search"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setPanel('')
          }}
        >
          <Search size={15} />
          <input
            type="search"
            placeholder="Search this site"
            aria-label="Search this site"
            value={query}
            onFocus={() => setPanel('search')}
            onChange={(e) => {
              setQuery(e.target.value)
              setPanel('search')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches.length) {
                window.location.assign(matches[0][1])
                close()
              }
            }}
          />
          {panel === 'search' && (
            <div className="hub-pop">
              {matches.map(([title, url]) => (
                <a key={title} href={url} onClick={close}>
                  {title}
                </a>
              ))}
              {!matches.length && <p>No matching pages</p>}
            </div>
          )}
        </div>
        <div className="hub-utils">
          <button
            onClick={share}
            aria-label="Copy page link"
            title="Copy page link"
          >
            <Link2 size={16} />
          </button>
          {copied && <span role="status">Link copied</span>}
          <a href="/?page=feed" title="Network news" aria-label="Network news">
            <Megaphone size={15} />
          </a>
          <a href="/#team" title="Team directory" aria-label="Team directory">
            <Users size={16} />
          </a>
          <a href="/?page=contact" title="Help" aria-label="Help">
            <HelpCircle size={16} />
          </a>
          <a href="/login">Log In</a>
        </div>
      </div>
      <div className={photo ? 'hub-banner hub-cover' : 'hub-banner'}>
        {photo && (
          <div
            className="hub-backdrop"
            data-photo={photo}
            key={photo}
            style={{ backgroundImage: 'url(/landing/' + photo + ')' }}
          />
        )}
        <div className="hub-topline">
          <a className="hub-title" href="/">
            THE HUB
          </a>
          <button
            className="hub-toggle"
            aria-label="Toggle menu"
            aria-expanded={mobile}
            onClick={() => {
              setPanel('')
              setMobile(!mobile)
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
          <nav className={mobile ? 'show' : ''}>
            <a href="/" className="hub-home">
              Home
            </a>
            {Object.entries(menus).map(([label, items]) => (
              <div
                className="hub-group"
                key={label}
                onMouseEnter={() => {
                  if (matchMedia('(hover:hover)').matches && !mobile)
                    setPanel(label)
                }}
                onMouseLeave={() => {
                  if (!mobile) setPanel('')
                }}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setPanel('')
                }}
              >
                <button
                  aria-expanded={panel === label}
                  onClick={() =>
                    setPanel(
                      panel === label && (mobile || !matchMedia('(hover:hover)').matches)
                        ? ''
                        : label,
                    )
                  }
                >
                  {label}
                  <ChevronDown size={17} />
                </button>
                {panel === label && (
                  <div className="hub-pop">
                    {items.map((item) => (
                      <a
                        key={item.href}
                        href={item.href}
                        aria-current={
                          location.search === item.href.slice(1)
                            ? 'page'
                            : undefined
                        }
                      >
                        <i aria-hidden="true">{item.icon}</i>
                        <span>
                          {item.text}
                          <small>{item.description}</small>
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <a className="hub-signup" href="/register">
              Sign Up
            </a>
          </nav>
        </div>
        {children ?? (
          <div className="hub-welcome">
            <h1>
              Welcome to the Campus
              <br />
              Placement Hub!
            </h1>
            <p>
              Find campus drives, hiring resources, and placement support for
              every step of your career journey.
            </p>
            <a href="/?page=contact">Contact Us</a>
          </div>
        )}
      </div>
    </header>
  )
}

function Resources() {
  const rail = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState([true, false])
  useEffect(() => {
    const el = rail.current!
    function update() {
      setEdges([
        el.scrollLeft < 2,
        el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
      ])
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update)
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [])
  function shift(direction: number) {
    const el = rail.current!
    const distance =
      el.children[1].getBoundingClientRect().left -
      el.children[0].getBoundingClientRect().left
    el.scrollBy({
      left: direction * distance,
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }
  return (
    <section className="hub-resources hub-width" id="resources">
      <h2>Make the most of campus placements</h2>
      <p>
        Explore the opportunities, tools, and resources that connect students,
        colleges, and employers.
      </p>
      <div className="hub-rail" ref={rail}>
        {cards.map(([title, url], i) => (
          <a key={title} href={url} className="hub-photo">
            <div
              className="hub-image"
              style={
                i < 5
                  ? { backgroundPosition: i * 25 + '% 23%' }
                  : {
                      backgroundImage:
                        'url(/landing/' +
                        (i === 5 ? 'interview.jpg' : 'handshake.jpg') +
                        ')',
                      backgroundSize: 'cover',
                    }
              }
            />
            <strong>{title}</strong>
            <span>
              <Plus size={16} strokeWidth={1.6} />
            </span>
          </a>
        ))}
      </div>
      <div className="hub-controls">
        <button
          aria-label="Previous resource"
          disabled={edges[0]}
          onClick={() => shift(-1)}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          aria-label="Next resource"
          disabled={edges[1]}
          onClick={() => shift(1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  )
}

const topics = [
  'Career development',
  'Interview preparation',
  'Industry networking',
  'Skill-building workshops',
]
const learning = [
  'Leadership development',
  'Digital skills training',
  'Communication workshops',
  'Mentorship programs',
]
const shades = ['#174c70', '#307fa4', '#58a6b3', '#94c9c0']
function Results({ labels, counts }: { labels: string[]; counts: number[] }) {
  const total = counts.reduce((a, b) => a + b, 0)
  return (
    <>
      <div className="vote-wheel">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {counts.map((number, i) => {
            const pct = (number / total) * 100
            const offset =
              (counts.slice(0, i).reduce((a, b) => a + b, 0) / total) * 100
            return (
              <circle
                key={i}
                cx="60"
                cy="60"
                r="48"
                pathLength={100}
                fill="none"
                stroke={shades[i]}
                strokeWidth={15}
                strokeDasharray={Math.max(0, pct - 5.6) + ' 100'}
                strokeDashoffset={-offset - 2.8}
                strokeLinecap="round"
              />
            )
          })}
        </svg>
        <strong>
          {total}
          <small>Votes</small>
        </strong>
      </div>
      {labels.map((text, i) => (
        <div className="vote-key" key={text}>
          <i style={{ background: shades[i] }} />
          {text}
          <span>{Math.round((counts[i] / total) * 100)}%</span>
        </div>
      ))}
    </>
  )
}
function Feedback() {
  const [saved, setSaved] = useState(
    () => localStorage.getItem('tpp-hub-topic') || '',
  )
  const [picked, setPicked] = useState(saved)
  const [editing, setEditing] = useState(!saved)
  const [filter, setFilter] = useState('')
  const shown = forms.filter(([title]) =>
    title.toLowerCase().includes(filter.toLowerCase().trim()),
  )
  return (
    <section className="hub-work hub-width" id="feedback">
      <div>
        <h2>Have your say</h2>
        <p>
          Help shape a better placement experience by sharing your feedback.
        </p>
        <div className="hub-polls">
          <article>
            <h3>What would you like to see more of from our team?</h3>
            {editing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!picked) return
                  localStorage.setItem('tpp-hub-topic', picked)
                  setSaved(picked)
                  setEditing(false)
                }}
              >
                <div className="vote-info">
                  Select one answer.
                  <span>
                    <Clock size={10} /> Quick poll
                  </span>
                </div>
                {topics.map((topic) => (
                  <label key={topic}>
                    <input
                      type="radio"
                      name="topic"
                      checked={topic === picked}
                      onChange={() => setPicked(topic)}
                      required
                    />
                    {topic}
                  </label>
                ))}
                <button type="submit">
                  Submit vote <ArrowRight size={12} />
                </button>
              </form>
            ) : (
              <>
                <p className="vote-success">
                  ✓ Saved on this device · Sample totals
                </p>
                <Results
                  labels={topics}
                  counts={[16, 21, 11, 16].map(
                    (n, i) => n + Number(topics[i] === saved),
                  )}
                />
                <button
                  className="vote-change"
                  onClick={() => setEditing(true)}
                >
                  Change vote
                </button>
              </>
            )}
          </article>
          <article>
            <h3>Which learning opportunity would you find most valuable?</h3>
            <p className="vote-success">Sample poll results</p>
            <Results labels={learning} counts={[23, 18, 11, 13]} />
            <div className="vote-bottom">65 votes</div>
          </article>
        </div>
      </div>
      <div id="forms">
        <h2>HR Forms</h2>
        <p>Find the forms you need.</p>
        <input
          type="search"
          placeholder="Search forms & documents"
          aria-label="Search forms"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <div className="hub-formlinks">
          {shown.map(([title, url]) => (
            <a key={title} href={url}>
              {title}
            </a>
          ))}
        </div>
        {!shown.length && <p>No matching forms.</p>}
      </div>
    </section>
  )
}

const people = [
  ['James Wilson', 'HR Business Partner', 'Head Office', 'Human Resources'],
  [
    'Emily Chen',
    'Compensation & Benefits Specialist',
    'Head Office',
    'Human Resources',
  ],
  [
    'Daniel Brooks',
    'Learning & Development Manager',
    'Head Office',
    'Training',
  ],
  [
    'Sarah Mitchell',
    'Director of People & Culture',
    'Head Office',
    'Human Resources',
  ],
  ['Maya Rao', 'Placement Coordinator', 'Hyderabad', 'Placements'],
  ['Arjun Kumar', 'Employer Relations Lead', 'Bengaluru', 'Placements'],
  ['Anita Roy', 'Training Coordinator', 'Hyderabad', 'Training'],
  ['David Miller', 'Recruitment Manager', 'Head Office', 'Human Resources'],
  ['Meera Shah', 'Student Advisor', 'Bengaluru', 'Placements'],
  ['Rahul Singh', 'Skills Trainer', 'Hyderabad', 'Training'],
  [
    'Olivia Hall',
    'People Operations Specialist',
    'Bengaluru',
    'Human Resources',
  ],
  ['Neha Patel', 'Campus Drive Manager', 'Head Office', 'Placements'],
]
function Team() {
  const [search, setSearch] = useState('')
  const [place, setPlace] = useState('')
  const [department, setDepartment] = useState('')
  const [page, setPage] = useState(0)
  const visible = people.filter(
    (p) =>
      (!place || place === p[2]) &&
      (!department || department === p[3]) &&
      p.join(' ').toLowerCase().includes(search.toLowerCase().trim()),
  )
  const last = Math.max(0, Math.ceil(visible.length / 4) - 1)
  return (
    <section id="team" className="hub-team">
      <div className="hub-width">
        <h2>Meet the Team</h2>
        <p>
          Not sure who to contact? Find the right person for your HR questions,
          training, and campus placements.
        </p>
        <div className="hub-filters">
          <label>
            <input
              type="search"
              placeholder="Search"
              aria-label="Search the team"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(0)
              }}
            />
            <Search size={16} />
          </label>
          {['Location', 'All departments'].map((label, i) => (
            <label key={label}>
              {i ? <Layers size={16} /> : <MapPin size={16} />}
              <select
                aria-label={label}
                value={i ? department : place}
                onChange={(e) => {
                  ;(i ? setDepartment : setPlace)(e.target.value)
                  setPage(0)
                }}
              >
                <option value="">{label}</option>
                {Array.from(new Set(people.map((p) => p[2 + i]))).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
          ))}
        </div>
        <div className="hub-people">
          {visible
            .slice(page * 4, page * 4 + 4)
            .map(([name, role, location]) => {
              const id = people.findIndex((p) => p[0] === name)
              const mail = name.toLowerCase().replace(' ', '.') + '@example.com'
              return (
                <article key={name}>
                  <div className="person-title">
                    <span className={'portrait face-' + id}>
                      {id === 0 || id === 3
                        ? ''
                        : name
                            .split(' ')
                            .map((word) => word[0])
                            .join('')}
                    </span>
                    <div>
                      <h3>{name}</h3>
                      <small>{role}</small>
                    </div>
                  </div>
                  <div>
                    <MapPin size={19} />
                    <span>
                      <b>Office Location</b>
                      {location}
                    </span>
                  </div>
                  <div>
                    <Phone size={18} />
                    <span>
                      <b>Business Phone</b>Ext. {2401 + id}
                    </span>
                  </div>
                  <div>
                    <Mail size={18} />
                    <span>
                      <b>E-mail</b>
                      <a href={'mailto:' + mail}>{mail}</a>
                    </span>
                  </div>
                </article>
              )
            })}
        </div>
        {!visible.length && <p>No team members match your search.</p>}
        {last > 0 && (
          <div className="team-pages">
            <button
              disabled={!page}
              aria-label="First page"
              onClick={() => setPage(0)}
            >
              <ChevronsLeft />
            </button>
            <button
              disabled={!page}
              aria-label="Previous page"
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft />
            </button>
            {Array.from({ length: last + 1 }, (_, i) => (
              <button
                key={i}
                aria-current={i === page ? 'page' : undefined}
                onClick={() => setPage(i)}
              >
                {i + 1}
              </button>
            ))}
            <button
              disabled={page === last}
              aria-label="Next page"
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight />
            </button>
            <button
              disabled={page === last}
              aria-label="Last page"
              onClick={() => setPage(last)}
            >
              <ChevronsRight />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

export default function Hub() {
  useEffect(() => {
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])
  return (
    <div className="hub">
      <HubHeader />
      <Resources />
      <Feedback />
      <Team />
      <HubFooter />
    </div>
  )
}

export function HubFooter() {
  return (
    <footer>
      <span>Copyright © 2026 TPO Bridge</span>
      <a href="/?page=platform">Platform</a>
      <a href="/?page=privacy">Privacy Policy</a>
      <a href="/?page=terms">Terms &amp; Conditions</a>
      <a href="/register">Sign Up</a>
      <a href="/?page=contact">Contact Us</a>
    </footer>
  )
}
