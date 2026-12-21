import { ChevronDown, Plus } from 'lucide-react'
import { useRef, useState, useEffect } from 'react'

const colleges = [
  [
    'Engineering & Technology Colleges',
    'BTech · BE · MTech',
    '/?page=inst-engineering',
  ],
  ['MBA & Management Institutes', 'MBA · PGDM · BBA', '/?page=inst-mba'],
  [
    'Polytechnic & Diploma Colleges',
    'Diploma · ITI · Polytechnic',
    '/?page=inst-polytechnic',
  ],
  [
    'Arts, Science & Commerce Colleges',
    'BA · BSc · BCom · BCA',
    '/?page=inst-arts-science',
  ],
  [
    'Law Colleges & Universities',
    'LLB · LLM · BA LLB · BBA LLB',
    '/?page=inst-law',
  ],
  ['Pharmacy Colleges', 'B.Pharm · M.Pharm · Pharm.D', '/?page=inst-pharmacy'],
  [
    'Nursing Colleges & Institutes',
    'B.Sc Nursing · GNM · M.Sc Nursing',
    '/?page=inst-nursing',
  ],
]

export default function Institutions() {
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!menu.current?.contains(e.target as Node)) setOpen(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  return (
    <section className="hub hub-choice">
      <div className="hub-width">
        <div className="hub-pick">
          <h2>Find your institution</h2>
          <div ref={menu}>
            <button aria-expanded={open} onClick={() => setOpen(!open)}>
              Select institution type <ChevronDown size={16} />
            </button>
            {open && (
              <div className="hub-pop">
                {colleges.map(([name, , href]) => (
                  <a key={href} href={href}>
                    {name}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="hub-options">
          {colleges.map(([name, courses, href], i) => (
            <a
              className="hub-option rv"
              data-delay={(i % 4) * 65}
              href={href}
              key={href}
            >
              <div
                className="hub-image"
                style={
                  i < 5
                    ? { backgroundPosition: [50, 75, 0, 25, 100][i] + '% 22%' }
                    : {
                        backgroundImage:
                          'url(/landing/' +
                          (i === 5 ? 'interview.jpg' : 'slide2.jpg') +
                          ')',
                        backgroundSize: 'cover',
                      }
                }
              />
              <div className="hub-option-copy">
                <h3>{name}</h3>
                <p>{courses}</p>
                <Plus size={20} />
              </div>
            </a>
          ))}
          <a className="hub-option hub-join" href="/tpo/register">
            <div className="hub-option-copy">
              <h3>Join the network</h3>
              <p>Set up your college profile and start meeting employers.</p>
              <span>Register your college →</span>
            </div>
          </a>
        </div>
      </div>
    </section>
  )
}
