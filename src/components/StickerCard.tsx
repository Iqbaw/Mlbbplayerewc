import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { motion, useAnimationControls } from 'framer-motion'
import type { Player, Team } from '@/data/types'
import { ROLE_CHIP, SLOT_CAPTION } from '@/data/types'
import { useAlbumStore, useCollectCount, useIsRevealed } from '@/store/useAlbumStore'
import { usePlayerPhoto } from '@/store/usePhotoStore'
import { burstFromElement } from '@/lib/confetti'
import { stickFeedback, tapFeedback } from '@/lib/haptics'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { formatCount, useCountUp } from '@/lib/useCountUp'
import { AlbumLogo } from './art/AlbumLogo'
import { HeroSilhouette } from './art/HeroSilhouette'
import { LaneIcon } from './art/LaneIcon'
import { Portrait } from './art/Portrait'

type Props = {
  team: Team
  player: Player
  index: number
  onOpenDetail: (index: number) => void
  className?: string
}

/** `image` is a real asset only when it looks like a path or a URL. */
function isImagePath(image: string): boolean {
  return image.startsWith('/') || image.startsWith('http://') || image.startsWith('https://')
}

export function StickerCard({ team, player, index, onOpenDetail, className }: Props) {
  /* An uploaded photo outranks whatever `roster.json` says: it is the user's own
     asset for this player, and it is a die-cut PNG, so it is framed with
     `contain` over the team colours rather than cropped to fill. */
  const photo = usePlayerPhoto(player.id)
  const revealed = useIsRevealed(team.slug, index)
  const count = useCollectCount(team.slug, index)
  const reveal = useAlbumStore((s) => s.reveal)
  const reduced = usePrefersReducedMotion()

  const rootRef = useRef<HTMLButtonElement>(null)
  const controls = useAnimationControls()
  const isLegend = Boolean(player.isLegend)

  /*
   * The pill ticks up when the card lands. Rewinding the target for a moment is
   * what makes the number visibly count rather than tick up by exactly one.
   * Driven from the click handler rather than an effect on `revealed`, so it
   * fires once per actual interaction and never re-fires on a re-render.
   */
  const [rewindTo, setRewindTo] = useState<number | null>(null)
  const shownCount = useCountUp(rewindTo ?? count, { enabled: !reduced })

  /* ── Holographic foil (legend cards only) ──────────────────────────── */
  const [foil, setFoil] = useState({ x: 0.5, y: 0.5 })

  useEffect(() => {
    if (!isLegend || reduced || typeof window === 'undefined') return
    // Gyro drives the foil on phones. iOS needs an explicit permission grant
    // that we deliberately do not prompt for, so this is Android-and-desktop
    // enhancement only — the pointer handler covers everything else.
    const onOrient = (e: DeviceOrientationEvent) => {
      const gamma = e.gamma ?? 0
      const beta = e.beta ?? 0
      setFoil({
        x: Math.min(1, Math.max(0, 0.5 + gamma / 90)),
        y: Math.min(1, Math.max(0, 0.5 + (beta - 45) / 90)),
      })
    }
    window.addEventListener('deviceorientation', onOrient)
    return () => window.removeEventListener('deviceorientation', onOrient)
  }, [isLegend, reduced])

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      if (!isLegend || reduced) return
      const r = e.currentTarget.getBoundingClientRect()
      setFoil({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height })
    },
    [isLegend, reduced],
  )

  /* ── Peel & stick ──────────────────────────────────────────────────── */
  const handleActivate = useCallback(() => {
    if (revealed) {
      tapFeedback()
      onOpenDetail(index)
      return
    }

    reveal(team.slug, index)
    stickFeedback()

    if (reduced) return

    // Wind the counter back, then release it as the card face turns over.
    setRewindTo(Math.max(0, count - Math.ceil(count * 0.16) - 3))
    window.setTimeout(() => setRewindTo(null), 300)

    // Overshoot lands as the flip finishes, then springs home.
    void controls
      .start({ scale: 1.12, transition: { duration: 0.26, ease: 'easeOut' } })
      .then(() => controls.start({ scale: 1, transition: SPRING }))

    // Fire the burst at the halfway point of the 500ms flip, when the card
    // face has just changed over.
    window.setTimeout(() => {
      burstFromElement(rootRef.current, [
        team.colors.primary,
        team.colors.accent,
        '#FFFFFF',
        isLegend ? '#FFD200' : team.colors.secondary,
      ], isLegend ? 44 : 28)
    }, 250)
  }, [revealed, reveal, team, index, onOpenDetail, reduced, controls, isLegend, count])

  const caption = SLOT_CAPTION[index] ?? ROLE_CHIP[player.role]
  const label = revealed
    ? `Kartu terkumpul: ${player.ign}, ${ROLE_CHIP[player.role]} ${team.name}. Tekan untuk lihat detail pemain.`
    : `Slot kosong ${caption}, tim ${team.name}. Tekan untuk menempel stiker.`

  const faceBase =
    'absolute inset-0 overflow-hidden rounded-[10px] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]'

  return (
    <motion.button
      ref={rootRef}
      type="button"
      onClick={handleActivate}
      onPointerMove={onPointerMove}
      aria-label={label}
      animate={controls}
      whileHover={reduced ? undefined : { y: -7 }}
      whileTap={reduced ? undefined : { scale: 0.97 }}
      transition={SPRING}
      className={[
        'group relative block aspect-[3/4] w-full select-none rounded-card',
        'sticker-die-cut bg-white',
        'transition-shadow duration-200 hover:shadow-sticker-lift',
        className ?? '',
      ].join(' ')}
      style={{ perspective: 1200 }}
    >
      {/* Holo rim for the legend card, sitting just outside the die-cut edge. */}
      {isLegend && (
        <span
          aria-hidden="true"
          className="holo-border pointer-events-none absolute -inset-[6px] -z-10 rounded-[22px] motion-safe:animate-holo-pan"
        />
      )}

      <motion.span
        className="relative block h-full w-full [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: revealed ? 180 : 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* ── Empty face ───────────────────────────────────────────────── */}
        <span className={`${faceBase} bg-gradient-to-br from-[#EDEDF2] to-[#C6C6D2]`}>
          <AlbumLogo
            mono
            className="absolute left-1/2 top-[42%] h-[58%] w-[58%] -translate-x-1/2 -translate-y-1/2 text-[#1B0B3B] opacity-30"
          />
          {/* Static kilau, replaced by a travelling shimmer on hover. */}
          <span
            aria-hidden="true"
            className="absolute -inset-y-8 left-[-30%] w-1/3 -skew-x-12 bg-white/45 blur-[2px] motion-safe:group-hover:animate-shimmer"
          />
          <span className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1 pb-3">
            <span className="label text-[9px] text-[#1B0B3B]/60">{caption}</span>
            <span className="label rounded-pill bg-[#1B0B3B] px-2.5 py-1 text-[8px] text-white/90">
              Tap to stick
            </span>
          </span>
        </span>

        {/* ── Collected face ───────────────────────────────────────────── */}
        <span className={`${faceBase} [transform:rotateY(180deg)]`}>
          {photo ? (
            <>
              {/* Team-coloured ground so a transparent cut-out never floats on
                  white, and the card keeps its identity. */}
              <span
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(120% 90% at 50% 8%, ${team.colors.primary} 0%, ${team.colors.secondary} 62%, #07070C 100%)`,
                }}
              />
              <img
                src={photo}
                alt={`${player.ign} — ${ROLE_CHIP[player.role]} ${team.name}`}
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain object-bottom"
              />
            </>
          ) : isImagePath(player.image) ? (
            <img
              src={player.image}
              alt={`${player.ign} — ${ROLE_CHIP[player.role]} ${team.name}`}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <Portrait
              seed={player.image || player.id}
              colors={team.colors}
              title={`Ilustrasi vektor ${player.ign}, ${ROLE_CHIP[player.role]} ${team.name}`}
              className="absolute inset-0 h-full w-full"
            />
          )}

          {/* Legibility scrim under the name block. */}
          <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

          {isLegend && (
            <>
              <span
                aria-hidden="true"
                className="holo-sheen pointer-events-none absolute inset-0 mix-blend-overlay"
                style={{
                  '--holo-angle': `${70 + foil.x * 80}deg`,
                  opacity: 0.55 + (1 - Math.abs(foil.y - 0.5) * 2) * 0.25,
                } as CSSProperties}
              />
              <span className="label absolute right-2 top-2 rounded-pill bg-black/70 px-2 py-1 text-[8px] text-sun">
                Legend
              </span>
            </>
          )}

          <HeroSilhouette
            hero={player.signatureHeroes[0] ?? player.ign}
            className="pointer-events-none absolute -right-3 bottom-6 h-24 w-24 text-white opacity-[0.14]"
          />

          {/* Roster number, bleeding off the bottom-left corner. */}
          <span
            aria-hidden="true"
            className="display text-outline absolute -bottom-3 left-0.5 text-[68px] leading-none opacity-80"
          >
            {player.jerseyNumber}
          </span>

          <span className="absolute inset-x-2 bottom-[46px] text-left">
            <span className="label block truncate text-[8px] text-white/70">{player.realName}</span>
            <span className="display block truncate text-[21px] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
              {player.ign}
            </span>
          </span>

          <span className="label absolute left-2 top-2 inline-flex items-center gap-1 rounded-pill bg-black/60 px-2 py-1 text-[8px] text-white">
            <LaneIcon role={player.role} className="h-3 w-3" />
            {ROLE_CHIP[player.role]}
          </span>

          {/* Collect counter */}
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-pill bg-black/78 px-2 py-1 text-[9px] font-bold tabular-nums text-white ring-1 ring-white/15">
            <svg viewBox="0 0 24 24" className="h-3 w-3" aria-hidden="true">
              <path
                d="M9 21V10.5l4-7.5c1.6 0 2.4 1 2 2.6L14.2 9H19a2 2 0 0 1 2 2.3l-1.2 7A2.4 2.4 0 0 1 17.4 21Z M3 10h4v11H3z"
                fill="currentColor"
              />
            </svg>
            {formatCount(shownCount)}
          </span>
        </span>
      </motion.span>
    </motion.button>
  )
}
