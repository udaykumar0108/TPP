import { useEffect, useRef, useState } from 'react'
import { Sun, Moon } from 'lucide-react'
import { pages, type PageName } from './directory'
import './pages.css'
import './controls.css'

const reveal = [
  '.rv',
  '.rv-left',
  '.rv-right',
  '.rv-scale',
  '.card',
  '.vm-card',
  '.feat-card',
  '.hl-row',
  '.step-card',
  '.pi',
  '.hiw-card',
  '.hiw-row',
  '.hiw-pill',
  '.ncard',
  '.quote-block',
  '.fcard',
  '.stat-num[data-end]',
  '.prob-item',
  '.bottom-strip',
  '.feat-cta-card',
  '.stat-card',
].join(',')

export default function PublicPage({ page }: { page: PageName }) {
  const ref = useRef<HTMLDivElement>(null)
  const [dark, setDark] = useState(false)
  const Content = pages[page]
  const themeEnabled =
    page.startsWith('inst-') || page === 'colleges' || page === 'employers'
  useEffect(() => {
    const root = ref.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const frames = new Set<number>()
    const timers = new Set<number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const el = entry.target as HTMLElement
          observer.unobserve(el)
          const delay = reduced ? 0 : Number(el.dataset.delay || 0)
          const show = () => {
            el.classList.add('visible', 'on', 'pi-vis', 'in')
            const end = Number(el.dataset.end)
            if (!(end > 0)) return
            const start = performance.now()
            let frame = 0
            function count(now: number) {
              frames.delete(frame)
              const fraction = reduced
                ? 1
                : Math.min(1, Math.max(0, (now - start) / 1200))
              el.textContent =
                Math.floor(fraction * end) + (el.dataset.sfx || '')
              if (fraction < 1) {
                frame = requestAnimationFrame(count)
                frames.add(frame)
              }
            }
            count(start)
          }
          if (delay) timers.add(window.setTimeout(show, delay))
          else show()
        }
      },
      { threshold: 0.08 },
    )
    root.querySelectorAll(reveal).forEach((el) => observer.observe(el))
    const hash = window.location.hash.slice(1)
    if (hash) document.getElementById(hash)?.scrollIntoView()
    return () => {
      observer.disconnect()
      frames.forEach(cancelAnimationFrame)
      timers.forEach(clearTimeout)
    }
  }, [page])
  return (
    <>
      <div
        className={page === 'institutions' ? 'hub-directory' : 'bridge-page'}
        data-page={page}
        data-theme={dark ? 'dark' : 'light'}
        ref={ref}
      >
        {themeEnabled && (
          <button
            className="page-theme"
            aria-label="Toggle dark mode"
            aria-pressed={dark}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        )}
        <Content />
      </div>
    </>
  )
}
