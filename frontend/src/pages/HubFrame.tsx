import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ArrowUpRight,
} from 'lucide-react'
import { HubHeader, HubFooter } from './Hub'
import type { PageName } from './public/directory'
import { menus } from './navigation'
import './HubFrame.css'

type Banner = [
  title: string,
  summary: string,
  photo: string,
  action?: string,
  href?: string,
]
const meeting = 'hub-hero.png'
const interview = 'interview.jpg'
const partnership = 'handshake.jpg'
const team = 'slide2.jpg'
const banners: Record<PageName | 'platform', Banner> = {
  company: [
    'About TPO Bridge',
    'Meet the people building closer connections between placement offices and employers across India.',
    meeting,
    'Our story',
    '/?page=who',
  ],
  who: [
    'Who We Are',
    'We started TPO Bridge after seeing skilled graduates go undiscovered. Today we help placement teams introduce them to employers.',
    team,
    'Our values',
    '#content',
  ],
  what: [
    'What We Do',
    'Explore the tools colleges and employers use to share opportunities, coordinate interviews and track offers.',
    interview,
    'Explore tools',
    '#content',
  ],
  vision: [
    'Vision & Mission',
    'We want every graduate to have a fair chance at a job, wherever they study.',
    partnership,
    'Our platform',
    '/?page=platform',
  ],
  institutions: [
    'Institutions',
    'Explore placement resources designed for the courses you teach and the employers you work with.',
    team,
    'Register your college',
    '/tpo/register',
  ],
  'inst-engineering': [
    'Engineering & Technology',
    'Coordinate shortlists, technical interviews and offers across every engineering department.',
    interview,
  ],
  'inst-mba': [
    'MBA & Management',
    'Introduce your management graduates to recruiters and coordinate internships and final placements.',
    partnership,
  ],
  'inst-polytechnic': [
    'Polytechnic & Diploma',
    'Show employers the practical skills your students bring to apprenticeships and technical roles.',
    team,
  ],
  'inst-arts-science': [
    'Arts, Science & Commerce',
    'Connect students across disciplines with employers who value their skills and experience.',
    meeting,
  ],
  'inst-law': [
    'Law Colleges',
    'Build relationships with law firms throughout the year, from the first internship to a graduate offer.',
    partnership,
  ],
  'inst-pharmacy': [
    'Pharmacy',
    'Share your students’ qualifications with employers in research, manufacturing and clinical practice.',
    interview,
  ],
  'inst-nursing': [
    'Nursing',
    'Help hospitals find graduates with the clinical experience and qualifications their teams need.',
    meeting,
  ],
  colleges: [
    'For Colleges',
    'Find employers, coordinate campus drives and track placement outcomes for every graduating class.',
    team,
    'Register your college',
    '/tpo/register',
  ],
  employers: [
    'For Employers',
    'Reach verified placement officers and organize interviews across multiple campuses.',
    interview,
    'Register your company',
    '/hr/register',
  ],
  outbound: [
    'Outbound Promo Link',
    'Share your placement profile with recruiters and start new conversations with employers.',
    meeting,
  ],
  inbound: [
    'Inbound Link',
    'Give visitors to your college website a direct way to contact your placement team.',
    team,
  ],
  campus: [
    'Campus Drive Link',
    'Invite colleges to your next hiring drive and manage responses in one place.',
    interview,
  ],
  feed: [
    'Network Feed',
    'Follow updates from partner colleges and employers, from open roles to upcoming drives.',
    meeting,
  ],
  dashboard: [
    'Owners Dashboard',
    'See how your placement season is progressing across departments, employers and graduating classes.',
    team,
  ],
  contact: [
    'Contact Us',
    'Get help with your account, a campus drive or a new partnership.',
    meeting,
    'Send a message',
    '#contactForm',
  ],
  privacy: [
    'Privacy Policy',
    'How Bend Reality Mentors PVT LTD, operating as TPO Bridge, collects, uses and protects your personal data.',
    team,
  ],
  terms: [
    'Terms & Conditions',
    'The agreement governing your use of the TPO Bridge campus placement platform.',
    partnership,
  ],
  platform: [
    'Connect Colleges & Employers',
    'Manage campus placements, from the first introduction to the final offer.',
    meeting,
    'Get started',
    '/register',
  ],
}
const accounts: Record<string, Banner> = {
  '/hr/company-verification': [
    'Company Verification',
    'Check your organization’s status and update verification details.',
    team,
  ],
  '/login': [
    'Welcome Back',
    'Sign in to your TPO Bridge account to continue.',
    meeting,
  ],
  '/register': [
    'Create an Account',
    'Choose the role that matches how you’ll use TPO Bridge.',
    team,
  ],
  '/tpo/register': [
    'College Registration',
    'Set up your placement office and connect with employers.',
    team,
  ],
  '/student/register': [
    'Student Registration',
    'Build your profile and find opportunities through your college.',
    meeting,
  ],
  '/hr/register': [
    'Employer Registration',
    'Join the network to recruit students and coordinate campus drives.',
    interview,
  ],
  '/provider/register': [
    'Provider Registration',
    'Bring training programs and workshops to colleges.',
    partnership,
  ],
  '/verify-email': [
    'Email Verification',
    'Confirm the email address associated with your account.',
    meeting,
  ],
  '/forgot-password': [
    'Account Recovery',
    'Request a secure link to reset your password.',
    meeting,
  ],
  '/reset-password': [
    'Reset Password',
    'Choose a new password for your account.',
    meeting,
  ],
}

const slides = [banners.platform, banners.employers, banners.colleges]
function BannerHeader({
  banner,
  platform,
}: {
  banner: Banner
  platform: boolean
}) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(
    () => !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const touch = useRef<number | null>(null)
  useEffect(() => {
    if (!playing || !platform) return
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % slides.length),
      5000,
    )
    return () => clearInterval(timer)
  }, [playing, platform])
  function select(i: number) {
    setIndex((i + slides.length) % slides.length)
    setPlaying(false)
  }
  const [title, summary, photo, label, url] = platform ? slides[index] : banner
  return (
    <div className={'hub hub-head' + (platform ? ' hub-slides' : '')}>
      <HubHeader photo={photo}>
        <div
          className="hub-caption"
          onTouchStart={(e) => {
            touch.current = e.touches[0].clientX
          }}
          onTouchEnd={(e) => {
            if (!platform || touch.current === null) return
            const dx = touch.current - e.changedTouches[0].clientX
            if (Math.abs(dx) > 50) select(index + Math.sign(dx))
            touch.current = null
          }}
        >
          <div
            key={title}
            className="hub-caption-text"
            aria-live={platform && !playing ? 'polite' : 'off'}
          >
            <h1>{title}</h1>
            <p>{summary}</p>
            {url && (
              <a href={url} onFocus={() => setPlaying(false)}>
                {label}
              </a>
            )}
          </div>
          {platform && (
            <div
              className="hub-slide-controls"
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') select(index + 1)
                if (e.key === 'ArrowLeft') select(index - 1)
              }}
            >
              <button
                aria-label="Previous slide"
                onClick={() => select(index - 1)}
              >
                <ChevronLeft />
              </button>
              {['The Network', 'For Employers', 'For Colleges'].map(
                (tab, i) => (
                  <button
                    className="hub-slide-tab"
                    key={tab}
                    aria-pressed={i === index}
                    onClick={() => select(i)}
                  >
                    {tab}
                  </button>
                ),
              )}
              <button aria-label="Next slide" onClick={() => select(index + 1)}>
                <ChevronRight />
              </button>
              <button
                aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
                onClick={() => setPlaying(!playing)}
              >
                {playing ? <Pause /> : <Play />}
              </button>
            </div>
          )}
        </div>
      </HubHeader>
    </div>
  )
}

function Explore({ route }: { route: string }) {
  const group = Object.values(menus).find((items) =>
    items.some((item) => item.href === '/?page=' + route),
  )
  const links = (
    route === 'company'
      ? menus.Features
      : group && group.length >= 4
        ? group
        : menus.Company
  ).filter((item) => item.href !== '/?page=' + route)
  return (
    <section className="hub hub-more">
      <div className="hub-width">
        <h2>Explore more</h2>
        <div className="hub-related">
          {links.slice(0, 3).map((item) => (
            <a key={item.href} href={item.href}>
              <ArrowUpRight size={19} />
              <strong>{item.text}</strong>
              <span>{item.description}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
export function HubFrame({
  route,
  children,
}: {
  route: string
  children: ReactNode
}) {
  const account = route.startsWith('/')
  const banner = account
    ? accounts[route]
    : banners[route as keyof typeof banners]
  const [title, summary, image, action, href] = banner
  const college = route.startsWith('inst-')
  useEffect(() => {
    const old = document.title
    document.title = title + ' | TPO Bridge'
    if (!location.hash) window.scrollTo(0, 0)
    return () => {
      document.title = old
    }
  }, [title])
  return (
    <div className="hub-frame" id="top" key={route}>
      <BannerHeader
        platform={route === 'platform'}
        banner={[
          title,
          summary,
          image,
          college ? 'Register your college' : action,
          college ? '/tpo/register' : href,
        ]}
      />
      <div id="content" className={account ? 'hub-account' : 'hub-body'}>
        {children}
      </div>
      {!account && <Explore route={route} />}
      <div className="hub">
        <HubFooter />
      </div>
    </div>
  )
}
export function AccountLayout() {
  const { pathname } = useLocation()
  return (
    <HubFrame route={pathname.toLowerCase().replace(/\/$/, '')}>
      <Outlet />
    </HubFrame>
  )
}
