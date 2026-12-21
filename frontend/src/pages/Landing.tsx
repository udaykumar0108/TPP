import { lazy, Suspense } from 'react'
import Hub from './Hub'
import { HubFrame } from './HubFrame'
import type { PageName } from './public/directory'

const LandingSections = lazy(() => import('./LandingSections'))
const PublicPage = lazy(() => import('./public/PublicPage'))

export default function Landing({
  page,
  platform,
}: {
  page?: PageName
  platform?: boolean
}) {
  if (!page && !platform) return <Hub />
  return (
    <HubFrame route={page ?? 'platform'}>
      <Suspense
        fallback={
          <div role="status" className="hub-loading">
            Loading…
          </div>
        }
      >
        {page ? <PublicPage key={page} page={page} /> : <LandingSections />}
      </Suspense>
    </HubFrame>
  )
}
