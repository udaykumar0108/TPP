import { lazy } from 'react'
export const pages = {
  company: lazy(() => import('./company')),
  who: lazy(() => import('./who')),
  what: lazy(() => import('./what')),
  vision: lazy(() => import('./vision')),
  institutions: lazy(() => import('./institutions')),
  'inst-engineering': lazy(() => import('./inst-engineering')),
  'inst-mba': lazy(() => import('./inst-mba')),
  'inst-polytechnic': lazy(() => import('./inst-polytechnic')),
  'inst-arts-science': lazy(() => import('./inst-arts-science')),
  'inst-law': lazy(() => import('./inst-law')),
  'inst-pharmacy': lazy(() => import('./inst-pharmacy')),
  'inst-nursing': lazy(() => import('./inst-nursing')),
  employers: lazy(() => import('./employers')),
  colleges: lazy(() => import('./colleges')),
  outbound: lazy(() => import('./outbound')),
  inbound: lazy(() => import('./inbound')),
  campus: lazy(() => import('./campus')),
  feed: lazy(() => import('./feed')),
  dashboard: lazy(() => import('./dashboard')),
  contact: lazy(() => import('./contact')),
  privacy: lazy(() => import('./privacy')),
  terms: lazy(() => import('./terms')),
}
export type PageName = keyof typeof pages
export function isPage(value: string | null): value is PageName {
  return value !== null && Object.prototype.hasOwnProperty.call(pages, value)
}
