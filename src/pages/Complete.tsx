import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { EVENT } from '@/data/teams'
import { useContentStore } from '@/store/useContentStore'
import { useAlbumStore, useTotalProgress } from '@/store/useAlbumStore'
import { celebrate, stopConfetti } from '@/lib/confetti'
import { celebrateFeedback } from '@/lib/haptics'
import { shareLink } from '@/lib/share'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { AlbumLogo } from '@/components/art/AlbumLogo'
import { Trophy } from '@/components/art/Trophy'

function formatDuration(fromIso?: string, toIso?: string): string | null {
  if (!fromIso || !toIso) return null
  const ms = new Date(toIso).getTime() - new Date(fromIso).getTime()
  if (!Number.isFinite(ms) || ms < 0) return null

  const mins = Math.floor(ms / 60000)
  const days = Math.floor(mins / 1440)
  const hours = Math.floor((mins % 1440) / 60)
  const minutes = mins % 60

  if (days > 0) return `${days} hari ${hours} jam`
  if (hours > 0) return `${hours} jam ${minutes} menit`
  if (minutes > 0) return `${minutes} menit`
  return 'kurang dari semenit'
}

function shareText(total: number): string {
  return `Gue udah ngumpulin semua ${total} kartu MLBB EWC 2026! Berani nyaingin?`
}

export default function Complete() {
  const teams = useContentStore((state) => state.teams.filter((team) => team.published !== false))
  const TOTAL = teams.reduce((sum, team) => sum + team.players.length, 0)
  const SHARE_TEXT = shareText(TOTAL)
  const total = useTotalProgress()
  const startedAt = useAlbumStore((s) => s.startedAt)
  const completedAt = useAlbumStore((s) => s.completedAt)
  const resetEverything = useAlbumStore((s) => s.resetEverything)
  const reduced = usePrefersReducedMotion()
  const [status, setStatus] = useState<string | null>(null)

  const isComplete = total >= TOTAL
  const duration = useMemo(() => formatDuration(startedAt, completedAt), [startedAt, completedAt])
  const shareUrl = typeof window === 'undefined' ? '' : window.location.origin

  useEffect(() => {
    if (!isComplete || reduced) return
    celebrateFeedback()
    const cancel = celebrate(['#00E5FF', '#FF2E88', '#FFD200', '#FFFFFF', '#22FF88'], 6)
    return () => {
      cancel()
      stopConfetti()
    }
  }, [isComplete, reduced])

  // A SPA cannot give crawlers a per-route OG tag, but updating them at runtime
  // does cover in-app previews and anything that executes JS. See README.
  useEffect(() => {
    if (!isComplete) return
    const prevTitle = document.title
    document.title = `Album selesai — ${TOTAL}/${TOTAL} · MLBB Player Album`
    const og = document.querySelector<HTMLMetaElement>('meta[property="og:image"]')
    const tw = document.querySelector<HTMLMetaElement>('meta[name="twitter:image"]')
    const prevOg = og?.content
    const prevTw = tw?.content
    if (og) og.content = `${window.location.origin}/og-complete.png`
    if (tw) tw.content = `${window.location.origin}/og-complete.png`
    return () => {
      document.title = prevTitle
      if (og && prevOg) og.content = prevOg
      if (tw && prevTw) tw.content = prevTw
    }
  }, [isComplete])

  const handleShare = useCallback(async () => {
    const result = await shareLink({
      title: 'MLBB Player Album — EWC 2026',
      text: SHARE_TEXT,
      url: shareUrl,
    })
    setStatus(
      result === 'shared'
        ? 'Terkirim!'
        : result === 'copied'
          ? 'Caption + link disalin ke clipboard.'
          : 'Belum berhasil — salin link dari address bar ya.',
    )
  }, [shareUrl])

  if (!isComplete) {
    return (
      <main className="grain grid min-dvh-screen place-items-center bg-indigo-deep px-6 text-center text-white">
        <div className="max-w-md">
          <AlbumLogo className="mx-auto h-24 w-24" />
          <h1 className="display mt-6 text-5xl">Belum selesai</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            Kamu baru mengumpulkan <strong className="text-cyan-electric">{total}</strong> dari{' '}
            {TOTAL} kartu. Layar perayaan terbuka otomatis begitu koleksinya penuh.
          </p>
          <Link to={`/album/${teams[0]?.slug ?? ''}`} className="pill mt-7 inline-flex">
            Lanjut ngumpulin
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="grain relative min-dvh-screen overflow-hidden bg-indigo-deep text-white">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(255,210,0,0.28),transparent_58%),radial-gradient(circle_at_15%_85%,rgba(255,46,136,0.3),transparent_55%),radial-gradient(circle_at_88%_18%,rgba(0,229,255,0.3),transparent_55%)]"
      />

      <div className="relative mx-auto flex min-dvh-screen max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <motion.div
          initial={reduced ? false : { opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SPRING, delay: 0.05 }}
          style={{ perspective: 1000 }}
        >
          <motion.div
            animate={reduced ? undefined : { rotateY: 360 }}
            transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
            style={{ transformStyle: 'preserve-3d' }}
          >
            <Trophy
              className="h-[clamp(180px,34vh,300px)] w-auto"
              title="Trofi orisinal penanda album lengkap"
            />
          </motion.div>
        </motion.div>

        <motion.h1
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.15 }}
          className="display mt-6 text-[clamp(2.8rem,12vw,6.5rem)] leading-[0.82]"
        >
          Album
          <br />
          Complete
        </motion.h1>

        <motion.div
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          className="mt-5 flex flex-wrap items-center justify-center gap-2"
        >
          <span className="label rounded-pill bg-white px-4 py-2 text-[10px] text-ink">
            {TOTAL}/{TOTAL} kartu
          </span>
          <span className="label rounded-pill border border-white/30 px-4 py-2 text-[10px] text-white">
            {teams.length} tim
          </span>
          {duration && (
            <span className="label rounded-pill border border-white/30 px-4 py-2 text-[10px] text-white">
              Waktu: {duration}
            </span>
          )}
        </motion.div>

        <motion.p
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45 }}
          className="mt-6 max-w-md text-sm leading-relaxed text-white/75"
        >
          “{SHARE_TEXT}”
        </motion.p>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.5 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            onClick={handleShare}
            className="pill border-white bg-white px-7 text-ink hover:bg-cyan-electric hover:text-ink"
          >
            Share hasil
          </button>
          <Link to={`/album/${teams[0]?.slug ?? ''}`} className="pill px-6">
            Lihat album
          </Link>
          <button
            type="button"
            onClick={() => {
              resetEverything()
              setStatus('Album dikosongkan. Mulai lagi dari nol!')
            }}
            className="pill px-6"
          >
            Mulai ulang
          </button>
        </motion.div>

        <p aria-live="polite" className="mt-4 min-h-[1.2em] text-xs text-white/60">
          {status}
        </p>

        <p className="label mt-10 text-[8px] text-white/35">
          {EVENT.city} · {EVENT.country} · Unofficial fan project
        </p>
      </div>
    </main>
  )
}
