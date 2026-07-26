import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { TEAMS } from '@/data/teams'
import Landing from '@/pages/Landing'

// The landing page is the entry point and stays in the main chunk; everything
// else loads on navigation, which keeps first paint cheap.
const Album = lazy(() => import('@/pages/Album'))
const Complete = lazy(() => import('@/pages/Complete'))
const NotFound = lazy(() => import('@/pages/NotFound'))

function RouteAnnouncer() {
  const { pathname } = useLocation()
  useEffect(() => {
    // Route changes in a SPA are silent for screen readers and reset no scroll
    // position; both are fixed here.
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])
  return null
}

function Loading() {
  return (
    <div className="grid min-dvh-screen place-items-center bg-ink" role="status" aria-live="polite">
      <span className="label animate-pulse text-white/50">Memuat album…</span>
    </div>
  )
}

export default function App() {
  const firstTeam = TEAMS[0]?.slug ?? ''

  return (
    <>
      <RouteAnnouncer />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route
            path="/album"
            element={firstTeam ? <Navigate to={`/album/${firstTeam}`} replace /> : <NotFound />}
          />
          <Route path="/album/:teamSlug" element={<Album />} />
          <Route path="/complete" element={<Complete />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}
