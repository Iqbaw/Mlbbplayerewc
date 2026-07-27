import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAdminStore } from '@/store/useAdminStore'
import { useContentStore } from '@/store/useContentStore'
import Landing from '@/pages/Landing'

const Album = lazy(() => import('@/pages/Album'))
const Complete = lazy(() => import('@/pages/Complete'))
const Admin = lazy(() => import('@/pages/Admin'))
const NotFound = lazy(() => import('@/pages/NotFound'))

function RouteAnnouncer() {
  const { pathname } = useLocation()
  useEffect(() => {
    // Block body on purpose: an implicit arrow return would hand React whatever
    // window.scrollTo() evaluates to as the effect's "cleanup", which React
    // later tries to call — crashing with "destroy is not a function".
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

function AlbumIndex() {
  const teams = useContentStore((state) => state.teams)
  return teams[0] ? <Navigate to={`/album/${teams[0].slug}`} replace /> : <NotFound />
}

export default function App() {
  const initializeAdmin = useAdminStore((state) => state.initialize)
  const hydrateContent = useContentStore((state) => state.hydrate)

  useEffect(() => {
    void Promise.all([initializeAdmin(), hydrateContent()])
  }, [initializeAdmin, hydrateContent])

  return (
    <>
      <RouteAnnouncer />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/album" element={<AlbumIndex />} />
          <Route path="/album/:teamSlug" element={<Album />} />
          <Route path="/complete" element={<Complete />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/foto" element={<Navigate to="/admin" replace />} />
          <Route path="/photos" element={<Navigate to="/admin" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}
