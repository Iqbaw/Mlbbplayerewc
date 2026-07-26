import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { EVENT, TEAMS, heroCandidates } from '@/data/teams'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { AlbumLogo } from '@/components/art/AlbumLogo'
import { HeroRender } from '@/components/art/HeroRender'
import { RotatingStamp } from '@/components/RotatingStamp'

export default function Landing() {
  const navigate = useNavigate()
  const reduced = usePrefersReducedMotion()
  const [leaving, setLeaving] = useState(false)

  // A different face on every page load — picked once per mount.
  const pick = useMemo(() => {
    const candidates = heroCandidates()
    return candidates[Math.floor(Math.random() * candidates.length)]
  }, [])

  const firstTeam = TEAMS[0]?.slug ?? ''

  const enterAlbum = useCallback(() => {
    if (reduced) {
      navigate(`/album/${firstTeam}`)
      return
    }
    setLeaving(true)
    window.setTimeout(() => navigate(`/album/${firstTeam}`), 460)
  }, [navigate, firstTeam, reduced])

  return (
    <main className="grain relative dvh-screen w-full overflow-hidden bg-indigo-deep text-white">
      {/* ── Background: indigo → electric cyan with an oversized right curve ── */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="lg-base" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#160830" />
            <stop offset="55%" stopColor="#1B0B3B" />
            <stop offset="100%" stopColor="#2B1170" />
          </linearGradient>
          <linearGradient id="lg-curve" x1="0.1" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00E5FF" />
            <stop offset="70%" stopColor="#0E7BE0" />
            <stop offset="100%" stopColor="#4B1CC4" />
          </linearGradient>
          <radialGradient id="lg-glow" cx="0.5" cy="0.46" r="0.42">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#00E5FF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1000" height="1000" fill="url(#lg-base)" />
        <path
          d="M1000,-40 L1000,1040 L470,1040 C650,760 720,380 540,-40 Z"
          fill="url(#lg-curve)"
          opacity="0.92"
        />
        <path
          d="M1000,120 L1000,1040 L700,1040 C820,780 860,420 760,120 Z"
          fill="#0A0A0F"
          opacity="0.18"
        />
        <path d="M-40,1040 L280,300 L420,1040 Z" fill="#FF2E88" opacity="0.16" />
        <ellipse cx="500" cy="470" rx="420" ry="420" fill="url(#lg-glow)" />
      </svg>

      {/* ── Title, deliberately behind the figure ────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center">
        <motion.p
          initial={reduced ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.05 }}
          className="label text-[clamp(0.55rem,1.7vw,0.85rem)] tracking-mega text-cyan-electric"
        >
          {EVENT.name}
        </motion.p>

        <motion.h1
          initial={reduced ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SPRING, delay: 0.1 }}
          className="display mt-2 text-[clamp(3rem,15.5vw,11.5rem)] leading-[0.78]"
        >
          <span className="block">MLBB Player</span>
          <span className="block">Album</span>
        </motion.h1>

        <motion.p
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          className="display mt-1 self-center text-[clamp(1rem,3.6vw,2.2rem)] text-sun sm:self-end sm:pr-[8vw]"
        >
          {EVENT.edition}
        </motion.p>
      </div>

      {/* ── The render, in front of the type ─────────────────────────────── */}
      {pick && (
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 60, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...SPRING, delay: 0.14 }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center"
        >
          <HeroRender
            seed={pick.player.image || pick.player.id}
            colors={pick.team.colors}
            number={pick.player.jerseyNumber}
            title={`Ilustrasi vektor pemain ${pick.player.ign} dari ${pick.team.name}`}
            className="h-[min(78vh,760px)] w-auto drop-shadow-[0_30px_60px_rgba(0,0,0,0.55)]"
          />
        </motion.div>
      )}

      {/* Name plate for whoever got picked — keeps the render honest. */}
      {pick && (
        <motion.p
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="label absolute bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap text-[8px] text-white/55"
        >
          {pick.player.ign} · {pick.team.shortName}
        </motion.p>
      )}

      {/* ── Left rail ────────────────────────────────────────────────────── */}
      <div className="absolute left-2 top-0 z-30 flex h-full flex-col items-center justify-start gap-6 py-4 sm:left-5">
        <AlbumLogo
          title="Lambang MLBB Player Album 2026"
          className="h-11 w-11 shrink-0 sm:h-14 sm:w-14"
        />
        <div className="vertical-rail label flex items-center gap-6 text-[9px] tracking-mega text-white/70">
          <span>{EVENT.dateRangeLabel}</span>
          <span aria-hidden="true" className="h-6 w-px bg-white/30" />
          <span>
            {EVENT.city} · {EVENT.countryCode}
          </span>
        </div>
      </div>

      {/* ── Right rail ───────────────────────────────────────────────────── */}
      <div className="absolute right-2 top-0 z-30 flex h-full items-center sm:right-5">
        <div className="vertical-rail label flex items-center gap-4 text-[9px] tracking-mega text-white/70">
          <span>{EVENT.teamsAtEvent} Teams</span>
          <span aria-hidden="true" className="h-8 w-px bg-white/25" />
          <span>{EVENT.playersAtEvent} Players</span>
          <span aria-hidden="true" className="h-8 w-px bg-white/25" />
          <span className="text-sun">*We only have {TEAMS.length}</span>
        </div>
      </div>

      {/* ── Spinning seal ────────────────────────────────────────────────── */}
      <motion.div
        initial={reduced ? false : { opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...SPRING, delay: 0.4 }}
        className="absolute left-[6%] top-[16%] z-30 hidden text-white/85 sm:block"
      >
        <RotatingStamp className="h-24 w-24 lg:h-32 lg:w-32" />
      </motion.div>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING, delay: 0.28 }}
        className="absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-center gap-2.5"
      >
        <button
          type="button"
          onClick={enterAlbum}
          className="group inline-flex min-h-[52px] items-center gap-3 rounded-pill border border-white/80 bg-white/5 px-8 py-3.5 label text-[11px] tracking-mega text-white backdrop-blur-md transition-all duration-200 hover:scale-[1.05] hover:bg-white hover:text-indigo-deep active:scale-100"
        >
          Open album
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              d="M4 12h15m0 0-6-6m6 6-6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <p className="label text-[8px] text-white/45">Unofficial fan project*</p>
      </motion.div>

      {/* ── Exit wipe ────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {leaving && (
          <motion.div
            key="wipe"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.42, ease: 'easeIn' }}
            className="pointer-events-none fixed inset-0 z-[100] bg-[#050508]"
          />
        )}
      </AnimatePresence>
    </main>
  )
}
