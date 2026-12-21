import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { apiFetch } from '../../services/api'
import { subscribeToInbox } from '../../services/notificationStream'
import {
  ArrowUpRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Grip,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  X,
} from 'lucide-react'
import {
  currentDestination,
  workspaces,
  type Role,
  type Destination,
} from './workspaceNavigation'
import '../../pages/Landing.css'
import './Workspace.css'

type Props = {
  role: Role
  name: string
  signOut: () => void
  children: ReactNode
  standalone?: boolean
  destinations?: Destination[]
}
function Shortcuts({
  items,
  standalone,
}: {
  items: Destination[]
  standalone: boolean
}) {
  const rail = useRef<HTMLDivElement>(null)
  const [bounds, setBounds] = useState([true, false])
  useEffect(() => {
    const row = rail.current!
    const update = () =>
      setBounds([
        row.scrollLeft < 2,
        row.scrollLeft + row.clientWidth >= row.scrollWidth - 2,
      ])
    const observer = new ResizeObserver(update)
    observer.observe(row)
    row.addEventListener('scroll', update)
    return () => {
      observer.disconnect()
      row.removeEventListener('scroll', update)
    }
  }, [])
  function move(by: number) {
    const el = rail.current!
    el.scrollBy({
      left:
        by *
        (el.children[1].getBoundingClientRect().x -
          el.children[0].getBoundingClientRect().x),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }
  return (
    <section className="desk-shortcuts" aria-label="Quick actions">
      <div>
        <h2>Quick actions</h2>
        <button
          aria-label="Previous action"
          disabled={bounds[0]}
          onClick={() => move(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label="Next action"
          disabled={bounds[1]}
          onClick={() => move(1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div
        ref={rail}
        className="desk-track"
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          event.preventDefault()
          const target = event.target as HTMLElement
          const next =
            event.key === 'ArrowRight'
              ? target.nextElementSibling
              : target.previousElementSibling
          if (next instanceof HTMLElement) next.focus()
        }}
      >
        {items.map(({ name, path }, i) => (
          <Link
            key={path}
            to={path}
            reloadDocument={standalone || path.endsWith('.html')}
          >
            <span style={{ backgroundPosition: (i % 5) * 25 + '% 25%' }} />
            <strong>{name}</strong>
            <Plus size={18} />
          </Link>
        ))}
      </div>
    </section>
  )
}

export function Workspace({
  role,
  name,
  signOut,
  children,
  standalone = false,
  destinations,
}: Props) {
  const { pathname } = useLocation()
  const { label, intro, action } = workspaces[role]
  const links = destinations ?? workspaces[role].links
  const active = currentDestination(links, pathname)
  const dashboard =
    pathname === links[0].path || pathname === '/tpo-dashboard.html'
  const [mini, setMini] = useState(
    () => localStorage.getItem('tpp-compact-menu') === 'true',
  )
  const [panel, setPanel] = useState('')
  const [term, setTerm] = useState('')
  const drawer = useRef<HTMLDialogElement>(null)
  const toolbar = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  const results = links.filter((item) =>
    item.name.toLowerCase().includes(term.toLowerCase().trim()),
  )
  const first = name.trim().split(/\s+/)[0]
  const title = dashboard
    ? first
      ? 'Welcome back, ' + first
      : 'Welcome back'
    : active.name
  const alerts = links.find((item) => item.path === '/notifications')
  const [unread, setUnread] = useState(0)
  const showAlerts = Boolean(alerts)
  useEffect(() => {
    if (showAlerts) return subscribeToInbox(setUnread)
  }, [showAlerts, role, name])
  useEffect(() => {
    if (!showAlerts) return
    let active = true
    const receive = (event: Event) => setUnread((event as CustomEvent<number>).detail)
    window.addEventListener('tpp:unread', receive)
    let pending = false
    const refresh = async () => {
      if (pathname === '/notifications' || document.hidden || pending) return
      pending = true
      try {
        const result = await apiFetch<{ count: number }>('/api/notifications/sync', { method: 'POST' })
        if (active) setUnread(result.count)
      } catch {
        // Keep the last known badge and retry on focus or the next refresh.
      } finally {
        pending = false
      }
    }
    void refresh()
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('tpp:unread', receive)
    }
  }, [showAlerts, pathname, role, name])
  const primary = links[1]
  const reload = (path: string) => standalone || path.endsWith('.html')
  useEffect(() => {
    drawer.current?.close()
    const original = document.title
    document.title = active.name + ' | TPO Bridge'
    window.scrollTo(0, 0)
    return () => {
      document.title = original
    }
  }, [pathname, active.name])
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPanel('')
        search.current?.blur()
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        search.current?.focus()
        search.current?.select()
        setPanel('search')
      }
    }
    function outside(e: PointerEvent) {
      if (!toolbar.current?.contains(e.target as Node)) setPanel('')
    }
    document.addEventListener('keydown', handleKey)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.removeEventListener('pointerdown', outside)
    }
  }, [])
  function toggleSidebar() {
    setMini(!mini)
    localStorage.setItem('tpp-compact-menu', String(!mini))
  }
  function navigation(mobile = false) {
    return (
      <>
        <div className="desk-brand">
          <Link
            to={links[0].path}
            reloadDocument={reload(links[0].path)}
            aria-label="Workspace home"
          >
            THE HUB
          </Link>
          <button
            aria-label={
              mobile
                ? 'Close menu'
                : mini
                  ? 'Expand sidebar'
                  : 'Collapse sidebar'
            }
            onClick={() => (mobile ? drawer.current?.close() : toggleSidebar())}
          >
            {mobile ? <X /> : mini ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
        </div>
        <div className="desk-role">{label}</div>
        <nav aria-label="Workspace navigation">
          {links.map(({ icon: Icon, path, name }) => (
            <Link
              key={path}
              aria-current={active.path === path ? 'page' : undefined}
              title={name}
              aria-label={name}
              to={path}
              reloadDocument={reload(path)}
              onClick={() => drawer.current?.close()}
            >
              <Icon />
              <span>{name}</span>
            </Link>
          ))}
        </nav>
        <button
          className="desk-logout"
          onClick={signOut}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut />
          <span>Sign out</span>
        </button>
      </>
    )
  }
  return (
    <div className={'desk' + (mini ? ' desk-mini' : '')}>
      <header
        className="desk-bar"
        ref={toolbar}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setPanel('')
        }}
      >
        <button
          className="desk-toggle"
          aria-label="Open menu"
          onClick={() => drawer.current?.showModal()}
        >
          <Menu />
        </button>
        <a className="desk-site" href="/?page=platform">
          <Grip /> <span>TPO Bridge</span>
        </a>
        <div className="desk-search">
          <Search />
          <input
            ref={search}
            type="search"
            placeholder="Search pages"
            aria-label="Search your workspace"
            autoComplete="off"
            value={term}
            onFocus={() => setPanel('search')}
            onClick={() => setPanel('search')}
            onChange={(e) => {
              setTerm(e.target.value)
              setPanel('search')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results.length)
                e.currentTarget.parentElement?.querySelector('a')?.click()
            }}
          />
          {panel === 'search' && (
            <div className="desk-popup">
              {results.map(({ path, name, icon: Icon }) => (
                <Link
                  to={path}
                  key={path}
                  reloadDocument={reload(path)}
                  onClick={() => {
                    setTerm('')
                    setPanel('')
                  }}
                >
                  <Icon />
                  {name}
                </Link>
              ))}
              {!results.length && <p>No matching pages</p>}
            </div>
          )}
        </div>
        <div className="desk-tools">
          {alerts && (
            <Link
              style={{ position: 'relative' }}
              aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
              title="Notifications"
              to={alerts.path}
              reloadDocument={standalone}
            >
              <Bell />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1 text-[11px] font-bold leading-4 text-white">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </Link>
          )}
          <a
            href="/?page=contact"
            aria-label="Contact support"
            title="Contact support"
          >
            <CircleHelp />
          </a>
          <button
            className="desk-avatar"
            aria-label="Account menu"
            aria-expanded={panel === 'user'}
            onClick={() => setPanel(panel === 'user' ? '' : 'user')}
          >
            {initials || role[0]}
          </button>
          {panel === 'user' && (
            <div className="desk-popup">
              <p>
                <strong>{name}</strong>
                <br />
                {label}
              </p>
              <a href="/?page=platform">
                <ArrowUpRight />
                Platform overview
              </a>
              <a href="/?page=contact">
                <CircleHelp />
                Contact support
              </a>
              <button onClick={signOut}>
                <LogOut />
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>
      <aside className="desk-nav">{navigation()}</aside>
      <dialog
        aria-label="Navigation"
        ref={drawer}
        onClick={(e) => {
          if (e.target === drawer.current) drawer.current.close()
        }}
      >
        <div className="desk-nav">{navigation(true)}</div>
      </dialog>
      <div className="desk-page">
        <div key={pathname} className="desk-view">
          <section
            className={'desk-cover' + (dashboard ? ' desk-welcome' : '')}
            aria-label={label}
          >
            <div className="desk-caption">
              {dashboard ? (
                <>
                  <h1>{title}</h1>
                  <p>{intro}</p>
                  <Link to={primary.path} reloadDocument={reload(primary.path)}>
                    {destinations ? primary.name : action}
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to={links[0].path}
                    reloadDocument={reload(links[0].path)}
                  >
                    {label}
                  </Link>
                  <ChevronRight size={17} />
                  <strong>{title}</strong>
                </>
              )}
            </div>
          </section>
          <div className="desk-inner">
            {dashboard && (
              <Shortcuts items={links.slice(1)} standalone={standalone} />
            )}
            <div className="desk-content">{children}</div>
          </div>
        </div>
        <footer className="desk-footer">
          <span>© 2026 TPO Bridge</span>
          <a href="/?page=privacy">Privacy Policy</a>
          <a href="/?page=terms">Terms</a>
          <a href="/?page=contact">Contact Us</a>
        </footer>
      </div>
    </div>
  )
}
