import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CARDS_PER_TEAM } from '@/data/types'
import { TEAMS, getTeam, hexToChannels, neighbourSlug } from '@/data/teams'
import { useAlbumStore, useTeamProgress, useTotalProgress } from '@/store/useAlbumStore'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { useSwipe } from '@/lib/useSwipe'
import { useCountUp } from '@/lib/useCountUp'
import { AlbumStage } from '@/components/AlbumStage'
import { BrushBackdrop } from '@/components/art/BrushBackdrop'
import { TeamCrest } from '@/components/art/TeamCrest'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PlayerModal } from '@/components/PlayerModal'
import { TeamDrawer } from '@/components/TeamDrawer'
import NotFound from './NotFound'

export default function Album() {
  const { teamSlug } = useParams<{ teamSlug: string }>()
  const navigate = useNavigate()
  const reduced = usePrefersReducedMotion()

  const team = getTeam(teamSlug)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [detailIndex, setDetailIndex] = useState<number | null>(null)
  const [direction, setDirection] = useState(1)

  const stageRef = useRef<HTMLDivElement>(null)
  const resetTeam = useAlbumStore((s) => s.resetTeam)
  const celebratePending = useAlbumStore((s) => s.celebratePending)
  const consumeCelebration = useAlbumStore((s) => s.consumeCelebration)

  const done = useTeamProgress(teamSlug ?? '')
  const total = useTotalProgress()
  const shownDone = useCountUp(done, { enabled: !reduced, duration: 450 })

  const go = useCallback(
    (dir: 1 | -1) => {
      if (!teamSlug) return
      setDirection(dir)
      setDetailIndex(null)
      navigate(`/album/${neighbourSlug(teamSlug, dir)}`)
    },
    [teamSlug, navigate],
  )

  const selectTeam = useCallback(
    (slug: string) => {
      if (!teamSlug) return
      const from = TEAMS.findIndex((t) => t.slug === teamSlug)
      const to = TEAMS.findIndex((t) => t.slug === slug)
      setDirection(to >= from ? 1 : -1)
      setDrawerOpen(false)
      setDetailIndex(null)
      navigate(`/album/${slug}`)
    },
    [teamSlug, navigate],
  )

  useSwipe(stageRef, {
    onSwipeLeft: () => go(1),
    onSwipeRight: () => go(-1),
    enabled: detailIndex === null && !drawerOpen && !confirmReset,
  })

  // Arrow keys move between teams, but never while a dialog owns the keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (detailIndex !== null || drawerOpen || confirmReset) return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, detailIndex, drawerOpen, confirmReset])

  // The final sticker sends everyone to the celebration screen.
  useEffect(() => {
    if (!celebratePending) return
    consumeCelebration()
    navigate('/complete')
  }, [celebratePending, consumeCelebration, navigate])

  const themeVars = useMemo(
    () =>
      team
        ? ({
            '--team-primary': hexToChannels(team.colors.primary),
            '--team-secondary': hexToChannels(team.colors.secondary),
            '--team-accent': hexToChannels(team.colors.accent),
          } as CSSProperties)
        : undefined,
    [team],
  )

  if (!team || !teamSlug) return <NotFound />

  const detailPlayer = detailIndex === null ? null : (team.players[detailIndex] ?? null)
  const slide = reduced ? 0 : 44

  return (
    <div className="relative min-dvh-screen text-white" style={themeVars}>
      {/* ── Backdrop, crossfading between teams ──────────────────────────── */}
      <div className="grain fixed inset-0 -z-10 overflow-hidden bg-ink">
        <AnimatePresence initial={false}>
          <motion.div
            key={team.slug}
            initial={{ opacity: 0, x: direction * slide }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * slide }}
            transition={{ duration: reduced ? 0 : 0.55, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            <BrushBackdrop
              seed={team.slug}
              colors={team.colors}
              className="h-full w-full"
            />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/70" />
      </div>

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/25 backdrop-blur-lg">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <Link to="/" className="pill min-w-[44px] shrink-0 px-3 sm:px-4">
            <span aria-hidden="true">‹</span>
            <span className="hidden sm:inline">Home</span>
          </Link>

          <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Tim sebelumnya"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-pill text-white/60 transition-colors hover:text-white md:hidden"
            >
              <Chevron dir="left" />
            </button>

            <div className="min-w-0 text-center">
              <h1 className="display truncate text-[clamp(1.1rem,4.6vw,2rem)] leading-none">
                {team.name}
              </h1>
              <p className="label mt-1 text-[9px] text-white/60">
                <span className="tabular-nums text-white">
                  {shownDone}/{CARDS_PER_TEAM}
                </span>
                <span aria-hidden="true" className="mx-1.5 text-team-accent">
                  ✦
                </span>
                <span className="tabular-nums">
                  total {total}/{TEAMS.length * CARDS_PER_TEAM}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Tim berikutnya"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-pill text-white/60 transition-colors hover:text-white md:hidden"
            >
              <Chevron dir="right" />
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Photo studio — the roster's faces are edited there, so it belongs
                next to the album rather than buried on the landing page. */}
            <Link to="/foto" className="pill px-3" title="Upload foto pemain">
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="13" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.9" />
              </svg>
              <span className="hidden sm:inline">Foto</span>
            </Link>

            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              disabled={done === 0}
              className="pill px-3 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-black/28 disabled:hover:text-white sm:px-4"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Thin progress bar — the fastest read of "how close am I". */}
        <div className="h-0.5 w-full bg-white/10">
          <motion.div
            className="h-full bg-team-accent"
            initial={false}
            animate={{ width: `${(done / CARDS_PER_TEAM) * 100}%` }}
            transition={SPRING}
          />
        </div>
      </header>

      {/* ── Stage ────────────────────────────────────────────────────────── */}
      <main ref={stageRef} className="relative px-3 pb-32 pt-5 sm:px-6 md:pb-28 md:pt-10">
        {/* Crest for small screens, where the stage version is hidden. */}
        <div className="mb-5 flex justify-center md:hidden">
          <motion.div
            animate={reduced ? undefined : { y: [-4, 4, -4] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <TeamCrest
              seed={team.crest || team.slug}
              label={team.shortName}
              colors={team.colors}
              decorative
              className="h-24 w-auto drop-shadow-[0_14px_28px_rgba(0,0,0,0.5)]"
            />
          </motion.div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={team.slug}
            initial={{ opacity: 0, x: direction * slide }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * slide }}
            transition={{ duration: reduced ? 0 : 0.22, ease: 'easeOut' }}
          >
            <AlbumStage team={team} onOpenDetail={setDetailIndex} />
          </motion.div>
        </AnimatePresence>

        <p className="mx-auto mt-10 max-w-xl text-center text-[11px] leading-relaxed text-white/35">
          Geser kiri/kanan atau pakai tombol ← → untuk ganti tim. Semua ilustrasi di album ini
          dibuat orisinal — proyek penggemar, tidak berafiliasi dengan Moonton atau Esports World
          Cup.
        </p>
      </main>

      {/* ── Edge arrows (md and up) ──────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => go(-1)}
        aria-label="Tim sebelumnya"
        className="pill fixed left-3 top-1/2 z-30 hidden h-12 w-12 -translate-y-1/2 px-0 md:grid md:place-items-center"
      >
        <Chevron dir="left" />
      </button>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label="Tim berikutnya"
        className="pill fixed right-3 top-1/2 z-30 hidden h-12 w-12 -translate-y-1/2 px-0 md:grid md:place-items-center"
      >
        <Chevron dir="right" />
      </button>

      {/* ── Teams button / bottom bar ────────────────────────────────────── */}
      <div className="fixed inset-x-0 bottom-0 z-[75] flex justify-center pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-expanded={drawerOpen}
          className="pill min-w-[168px] border-white/60 bg-black/70 px-6 shadow-[0_10px_36px_rgba(0,0,0,0.5)]"
        >
          {drawerOpen ? 'Close' : `Teams · ${TEAMS.length}`}
        </button>
      </div>

      <TeamDrawer
        open={drawerOpen}
        activeSlug={team.slug}
        onSelect={selectTeam}
        onClose={() => setDrawerOpen(false)}
      />

      <PlayerModal team={team} player={detailPlayer} onClose={() => setDetailIndex(null)} />

      <ConfirmDialog
        open={confirmReset}
        title={`Reset ${team.shortName}?`}
        body={`Semua ${done} stiker ${team.name} yang sudah kamu tempel akan dihapus. Album tim lain tidak terpengaruh. Tindakan ini tidak bisa dibatalkan.`}
        confirmLabel="Ya, reset tim ini"
        onConfirm={() => {
          resetTeam(team.slug)
          setConfirmReset(false)
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  )
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
