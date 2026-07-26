import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { TEAMS } from '@/data/teams'
import { usePhotoStore } from '@/store/usePhotoStore'
import Landing from '@/pages/Landing'

// The landing page is the entry point and stays in the main chunk; everything
// else loads on navigation, which keeps first paint cheap.
const Album = lazy(() => import('@/pages/Album'))
const Complete = lazy(() => import('@/pages/Complete'))
const Photos = lazy(() => import('@/pages/Photos'))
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
  const hydratePhotos = usePhotoStore((s) => s.hydrate)

  // Uploaded photos live in IndexedDB, so they can only be read asynchronously.
  // Kick that off once on boot — the landing hero and every sticker swap to the
  // real photo as soon as it resolves.
  useEffect(() => {
    void hydratePhotos()
  }, [hydratePhotos])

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
          <Route path="/foto" element={<Photos />} />
          {/* English alias — the page is linked from a few places. */}
          <Route path="/photos" element={<Navigate to="/foto" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}
