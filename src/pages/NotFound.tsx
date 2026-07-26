import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { TEAMS } from '@/data/teams'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { AlbumLogo } from '@/components/art/AlbumLogo'

/** 404, themed as a sticker that never made it into the album. */
export default function NotFound() {
  const reduced = usePrefersReducedMotion()

  return (
    <main className="grain grid min-dvh-screen place-items-center overflow-hidden bg-indigo-deep px-6 py-16 text-white">
      <div className="flex max-w-lg flex-col items-center text-center">
        <motion.div
          initial={reduced ? false : { rotate: -14, y: -30, opacity: 0 }}
          animate={{ rotate: -7, y: 0, opacity: 1 }}
          transition={SPRING}
          className="sticker-die-cut relative aspect-[3/4] w-44 bg-gradient-to-br from-[#EDEDF2] to-[#C6C6D2]"
        >
          <div className="absolute inset-0 overflow-hidden rounded-[10px]">
            <AlbumLogo
              mono
              className="absolute left-1/2 top-1/2 h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2 text-[#1B0B3B] opacity-25"
            />
            {/* Peeled corner — the whole joke of the page. */}
            <svg viewBox="0 0 100 100" className="absolute -right-px -top-px h-16 w-16">
              <path d="M100,0 L100,52 L48,0 Z" fill="#1B0B3B" />
              <path d="M100,0 L48,0 L100,52 Z" fill="#2E1668" />
              <path d="M100,52 L48,0 L100,0 Z" fill="none" stroke="#fff" strokeWidth="2" />
            </svg>
          </div>
        </motion.div>

        <h1 className="display mt-8 text-[clamp(3rem,14vw,6rem)] leading-none">404</h1>
        <p className="display mt-1 text-2xl text-cyan-electric">Stiker ini hilang</p>
        <p className="mt-4 text-sm leading-relaxed text-white/70">
          Halaman yang kamu cari nggak ada di album. Mungkin ketinggalan di bungkus, atau
          ketuker sama kembaran yang udah kamu punya.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <Link to="/" className="pill px-6">
            Balik ke depan
          </Link>
          <Link to={`/album/${TEAMS[0]?.slug ?? ''}`} className="pill px-6">
            Buka album
          </Link>
        </div>
      </div>
    </main>
  )
}
