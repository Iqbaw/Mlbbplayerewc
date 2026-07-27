import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { EVENT, TEAMS, heroCandidates } from '@/data/teams'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { useContentStore } from '@/store/useContentStore'
import { HeroRender } from '@/components/art/HeroRender'
import { RotatingStamp } from '@/components/RotatingStamp'
import { Trophy } from '@/components/art/Trophy'

/**
 * The poster.
 *
 * One flat acid-lime field, a deep green panel swinging in from the right, and
 * a stacked wordmark set in a single wide black grotesk — the figure stands in
 * front of the type, the metadata is exiled to two vertical rails, and nothing
 * else is allowed on the page. Every element is positioned in viewport units so
 * the composition holds its proportions from a phone to an ultrawide.
 */

export default function Landing() {
  const navigate = useNavigate()
  const reduced = usePrefersReducedMotion()
  const [leaving, setLeaving] = useState(false)

  const teams = useContentStore((state) => state.teams)
  const contentKey = teams.map((team) => `${team.slug}:${team.players.map((player) => player.image).join(',')}`).join('|')

  /* Build the pool of swappable players. Real CMS cut-outs (uploaded photos)
     always win; procedural vector candidates remain the zero-configuration
     fallback when nobody has uploaded yet. */
  const pool = useMemo(() => {
    const allPlayers = teams.flatMap((team) => team.players.map((player) => ({ player, team })))
    const uploaded = allPlayers.filter((entry) => /^(https?:\/\/|\/)/.test(entry.player.image))
    return uploaded.length > 0 ? uploaded : heroCandidates()
  }, [contentKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const [pickIndex, setPickIndex] = useState(() => Math.floor(Math.random() * Math.max(1, pool.length)))
  const pick = pool[pickIndex % pool.length] ?? pool[0]

  /* SWAP — cycle to the next player in the pool (random offset if pool > 2). */
  const swap = useCallback(() => {
    if (pool.length <= 1) return
    setPickIndex((current) => {
      if (pool.length === 2) return (current + 1) % 2
      // Jump 1–(pool.length-1) ahead so the same player never repeats.
      const jump = 1 + Math.floor(Math.random() * (pool.length - 1))
      return (current + jump) % pool.length
    })
  }, [pool.length])

  const heroPhoto = pick && /^(https?:\/\/|\/)/.test(pick.player.image) ? pick.player.image : undefined
  const firstTeam = teams[0]?.slug ?? TEAMS[0]?.slug ?? ''

  /* ── Secret admin access ────────────────────────────────────────────────
     There is no visible "admin" link on the poster. Two hidden gestures open
     the studio, so a regular visitor never stumbles into it:
       1. Tap the trophy badge 5× within 1.6s (works on touch + mouse).
       2. Type the word "admin" on a physical keyboard. */
  const tapCount = useRef(0)
  const tapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const secretTap = useCallback(() => {
    tapCount.current += 1
    if (tapTimer.current) clearTimeout(tapTimer.current)
    if (tapCount.current >= 5) {
      tapCount.current = 0
      navigate('/admin')
      return
    }
    tapTimer.current = setTimeout(() => {
      tapCount.current = 0
    }, 1600)
  }, [navigate])

  useEffect(() => {
    let typed = ''
    const onKey = (event: KeyboardEvent) => {
      if (event.key.length !== 1) return
      typed = (typed + event.key.toLowerCase()).slice(-5)
      if (typed === 'admin') navigate('/admin')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const enterAlbum = useCallback(() => {
    if (reduced) {
      navigate(`/album/${firstTeam}`)
      return
    }
    setLeaving(true)
    window.setTimeout(() => navigate(`/album/${firstTeam}`), 460)
  }, [navigate, firstTeam, reduced])

  return (
    <main className="relative dvh-screen w-full overflow-hidden bg-acid text-white">
      {/* ── Field: lime, with the green panel curving in from the right ──── */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="poster-lime" x1="0" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="#D7F84A" />
            <stop offset="52%" stopColor="#C8F031" />
            <stop offset="100%" stopColor="#BCEA20" />
          </linearGradient>
          <linearGradient id="poster-green" x1="0" y1="0.1" x2="1" y2="1">
            <stop offset="0%" stopColor="#1FBE3A" />
            <stop offset="60%" stopColor="#28CE44" />
            <stop offset="100%" stopColor="#3CDD53" />
          </linearGradient>
          <radialGradient id="poster-ground" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#0B6B1E" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0B6B1E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1000" height="1000" fill="url(#poster-lime)" />

        {/* The signature curve — leftmost at mid-height, so it reads as a disc
            passing behind the figure rather than a diagonal. */}
        <path d="M1000,-20 L1000,1020 L636,1020 C566,700 562,330 656,-20 Z" fill="url(#poster-green)" />

        {/* Bright shard: the one piece of asymmetry in the layout. Thrown out to
            the left so it lands on the lime, where it can actually be seen. */}
        <path d="M666,368 L286,672 C486,656 606,566 684,470 Z" fill="#41DE45" opacity="0.95" />
        <path
          d="M664,432 C588,528 478,592 372,650 C506,636 606,578 676,498 Z"
          fill="#7CF06B"
          opacity="0.4"
        />

        {/* Grounds the figure without drawing a hard shadow. */}
        <ellipse cx="500" cy="985" rx="330" ry="70" fill="url(#poster-ground)" />
      </svg>

      {/* ── Wordmark, deliberately behind the figure ─────────────────────── */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-center pl-[11vw] pr-[9vw] sm:pl-[13vw]">
        <motion.p
          initial={reduced ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.05 }}
          className="poster-label on-acid ml-[0.35vw] text-[clamp(0.62rem,1.9vw,1.5rem)] text-white"
        >
          MLBB {EVENT.name}
        </motion.p>

        <motion.h1
          initial={reduced ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SPRING, delay: 0.1 }}
          className="poster mt-[0.6vw] text-[clamp(3.2rem,13.4vw,10.5rem)] text-white"
        >
          <span className="block">Player</span>
          <span className="flex items-end gap-[0.06em]">
            <span>Album</span>
            {/* The edition, hung off the baseline of the second line. */}
            <span className="poster-label pb-[0.14em] text-[0.2em] tracking-[0.06em]">
              {EVENT.edition}
            </span>
          </span>
        </motion.h1>
      </div>

      {/* ── The figure, in front of the type ─────────────────────────────── */}
      {pick && (
        <AnimatePresence mode="wait">
          <motion.div
            key={`hero-${pickIndex}`}
            initial={reduced ? false : { opacity: 0, y: 48, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: -30, scale: 0.95 }}
            transition={{ ...SPRING, delay: 0.14 }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center"
          >
            {heroPhoto ? (
              <img
                src={heroPhoto}
                alt={`Foto ${pick.player.ign} dari ${pick.team.name}`}
                decoding="async"
                className="h-[min(92vh,940px)] w-auto max-w-[94vw] object-contain object-bottom drop-shadow-[0_28px_46px_rgba(11,80,24,0.34)]"
              />
            ) : (
              <HeroRender
                seed={pick.player.image || pick.player.id}
                colors={pick.team.colors}
                number={pick.player.jerseyNumber}
                title={`Ilustrasi vektor pemain ${pick.player.ign} dari ${pick.team.name}`}
                className="h-[min(90vh,900px)] w-auto drop-shadow-[0_28px_46px_rgba(11,80,24,0.34)]"
              />
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* ── Left rail: badge + dates ─────────────────────────────────────── */}
      <div className="absolute inset-y-0 left-1.5 z-30 flex flex-col items-center gap-6 py-3 sm:left-4 sm:py-5">
        {/* The die-cut event tab. White card, gold cup, year, event tag.
            Doubles as the hidden admin door: five quick taps opens the studio. */}
        <button
          type="button"
          onClick={secretTap}
          aria-label="Esports World Cup 2026"
          className="flex w-[38px] shrink-0 cursor-default flex-col items-center gap-1 rounded-[14px] bg-white px-1 pb-2 pt-2.5 shadow-[0_6px_18px_-6px_rgba(12,60,10,0.45)] outline-none sm:w-[46px] sm:rounded-[18px]"
        >
          <Trophy title="Trofi Esports World Cup" className="h-6 w-auto sm:h-8" />
          <span className="poster vertical-rail-down text-[15px] leading-none text-grass-dark sm:text-[19px]">
            26
          </span>
          <span className="poster-label text-[6px] text-ink/80 sm:text-[7px]">EWC</span>
        </button>

        {/* `.vertical-rail` is rotated 180°, which reverses the flex order on
            screen — hence city first in the markup, dates first on the page. */}
        <div className="vertical-rail poster-label on-acid flex items-center gap-5 text-[clamp(7px,0.85vw,11px)] text-white">
          <span>
            {EVENT.city} · {EVENT.countryCode}
          </span>
          <span aria-hidden="true" className="h-5 w-px bg-white/60" />
          <span>{EVENT.dateRangeLabel}</span>
        </div>
      </div>

      {/* ── Right rail: the numbers, and an honest asterisk ──────────────── */}
      <div className="absolute inset-y-0 right-1.5 z-30 flex flex-col items-center justify-start gap-5 py-3 sm:right-4 sm:py-5">
        <div className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[7px] bg-white/25 sm:h-8 sm:w-8">
          <span className="poster text-[13px] leading-none text-white sm:text-[15px]">26</span>
        </div>
        <div className="vertical-rail-down poster-label on-acid flex items-center gap-5 text-[clamp(7px,0.85vw,11px)] text-white">
          <span>{EVENT.teamsAtEvent} Teams</span>
          <span aria-hidden="true" className="h-5 w-px bg-white/60" />
          <span>{EVENT.playersAtEvent} Players</span>
          <span aria-hidden="true" className="h-5 w-px bg-white/60" />
          <span>*We only have {TEAMS.length}</span>
        </div>
      </div>

      {/* ── The seal (tap = SWAP player) ──────────────────────────────── */}
      <motion.button
        type="button"
        onClick={swap}
        aria-label="Swap — ganti pemain yang ditampilkan"
        initial={reduced ? false : { opacity: 0, scale: 0.82 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...SPRING, delay: 0.4 }}
        className="absolute left-[61%] top-[11%] z-30 hidden cursor-pointer text-white outline-none transition-transform active:scale-90 sm:block"
      >
        <RotatingStamp className="h-[9vw] max-h-[104px] w-[9vw] max-w-[104px]" />
      </motion.button>

      {/* ── Player name badge ──────────────────────────────────────────── */}
      {pick && (
        <AnimatePresence mode="wait">
          <motion.p
            key={`name-${pickIndex}`}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute bottom-[max(6rem,calc(env(safe-area-inset-bottom)+5rem))] left-1/2 z-25 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/60 px-4 py-1.5 text-center backdrop-blur-md"
          >
            <span className="poster text-sm text-white">{pick.player.ign}</span>
            <span className="ml-2 text-[10px] text-white/60">{pick.team.shortName}</span>
          </motion.p>
        </AnimatePresence>
      )}

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING, delay: 0.28 }}
        className="absolute inset-x-0 bottom-[max(1.6rem,calc(env(safe-area-inset-bottom)+0.75rem))] z-30 flex flex-col items-center gap-3"
      >
        {/* SWAP button — visible on both mobile and desktop */}
        <button
          type="button"
          onClick={swap}
          aria-label="Swap — ganti pemain"
          className="poster-label flex items-center gap-1.5 rounded-pill border-2 border-white/60 bg-white/15 px-4 py-2 text-[clamp(8px,0.9vw,11px)] text-white backdrop-blur-sm transition-all hover:border-white hover:bg-white/25 active:scale-95 sm:hidden"
        >
          <svg viewBox="0 0 48 48" className="h-3.5 w-3.5" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 18h30l-8-8" />
              <path d="M40 30H10l8 8" />
            </g>
          </svg>
          SWAP
        </button>

        <button
          type="button"
          onClick={enterAlbum}
          className="pill-poster poster-label text-[clamp(9px,1.05vw,13px)]"
        >
          Open Album
        </button>

        {/* Footnote only. The admin studio has no visible link — it is reached
            through the hidden gestures wired above. */}
        <p className="poster-label on-acid text-[clamp(6px,0.75vw,9px)] text-white/90">
          Unofficial Album*
        </p>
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
