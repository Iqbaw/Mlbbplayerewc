import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Player, Team } from '@/data/types'
import { ROLE_CHIP, SLOT_CAPTION } from '@/data/types'
import { useAlbumStore, useIsRevealed } from '@/store/useAlbumStore'
import { useFireTotal, useVoteStore } from '@/store/useVoteStore'
import { burstFromElement } from '@/lib/confetti'
import { stickFeedback, tapFeedback } from '@/lib/haptics'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { formatCount } from '@/lib/useCountUp'
import { AlbumLogo } from './art/AlbumLogo'
import { LaneIcon } from './art/LaneIcon'
import { Portrait } from './art/Portrait'

type Props = {
  team: Team
  player: Player
  index: number
  onOpenDetail: (index: number) => void
  className?: string
  disabledInteraction?: boolean
}

function isImagePath(image: string): boolean {
  return /^(\/|https?:\/\/|blob:|data:)/.test(image)
}

/**
 * Head breakout geometry.
 *
 * The cut-out is painted twice: once inside the clipped card (body, behind the
 * white frame) and once above the frame (head). Both copies MUST share the exact
 * same box, otherwise `object-contain` scales them differently and the head
 * lands offset from the body — which reads as a second, detached head.
 *
 * So the artwork box is defined once here and reused by both layers: it starts
 * BREAKOUT_PCT above the card and is that much taller, with the image bottom
 * pinned to the card bottom (`object-bottom`).
 */
const BREAKOUT_PCT = 18

/** Thickness of the white die-cut frame. Single source of truth: the frame
    overlay and the breakout clip below both derive from it. */
const FRAME_PX = 6

const ART_BOX = {
  left: 0,
  right: 0,
  top: `-${BREAKOUT_PCT}%`,
  height: `${100 + BREAKOUT_PCT}%`,
} as const

/* Where the card's top edge falls inside that taller box, as a percentage of
   the box height. Everything below it is already drawn by the clipped layer, so
   the breakout layer keeps only the slice above it. */
const CARD_TOP_IN_BOX = (BREAKOUT_PCT / (100 + BREAKOUT_PCT)) * 100

/**
 * The breakout slice reaches FRAME_PX *past* the card's top edge on purpose.
 *
 * Clipping exactly at the edge left the frame's own top border painted over the
 * head, because that border sits inside the card. Extending the slice by the
 * border thickness puts the head's pixels above it, so the white line runs
 * behind the head while still showing on either side of it (the cut-out is
 * transparent there).
 */
const BREAKOUT_CLIP =
  `inset(0 0 calc(${(100 - CARD_TOP_IN_BOX).toFixed(3)}% - ${FRAME_PX}px) 0)`

function StickerCardImpl({
  team,
  player,
  index,
  onOpenDetail,
  className,
  disabledInteraction = false,
}: Props) {
  const photo = isImagePath(player.image) ? player.image : undefined
  const revealed = useIsRevealed(team.slug, player.id)
  const total = useFireTotal(player.id)
  const vote = useVoteStore((state) => state.vote)
  const voting = useVoteStore((state) => Boolean(state.busy[player.id]))
  const reveal = useAlbumStore((state) => state.reveal)
  const reduced = usePrefersReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const [fires, setFires] = useState<number[]>([])
  const [voteNote, setVoteNote] = useState<string | null>(null)

  /* Warm the image cache while the card is still face-down, during idle time.
     Decoding a full-size cut-out at the moment of the tap was the single
     longest frame in the reveal; by then it is already decoded. */
  useEffect(() => {
    if (!photo || revealed) return
    const idle = (window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    }).requestIdleCallback
    const preload = () => {
      const img = new Image()
      img.decoding = 'async'
      img.src = photo
    }
    if (typeof idle === 'function') {
      const handle = idle(preload, { timeout: 2500 })
      return () => (window as unknown as { cancelIdleCallback?: (h: number) => void })
        .cancelIdleCallback?.(handle)
    }
    const timer = window.setTimeout(preload, 900)
    return () => window.clearTimeout(timer)
  }, [photo, revealed])

  const activate = useCallback(() => {
    if (disabledInteraction) return
    if (revealed) {
      tapFeedback()
      onOpenDetail(index)
      return
    }
    reveal(team.slug, player.id)
    stickFeedback()
    if (!reduced) {
      // Wait for the reveal to paint before spawning particles, so the confetti
      // rAF loop never competes with the card's own commit for the same frame.
      requestAnimationFrame(() => {
        window.setTimeout(() => {
          burstFromElement(rootRef.current, [team.colors.primary, team.colors.accent, '#fff'], 16)
        }, 90)
      })
    }
  }, [disabledInteraction, revealed, onOpenDetail, index, reveal, team, player.id, reduced])

  const castFire = useCallback(async () => {
    if (voting || disabledInteraction) return
    setVoteNote(null)
    const result = await vote(player.id)
    if (result.accepted) {
      const stamp = Date.now()
      setFires(Array.from({ length: 8 }, (_, i) => stamp + i))
      window.setTimeout(() => setFires([]), 1050)
      stickFeedback()
    } else {
      setVoteNote(result.error ? 'Coba lagi' : 'Sudah vote hari ini')
      window.setTimeout(() => setVoteNote(null), 1800)
    }
  }, [voting, disabledInteraction, vote, player.id])

  const caption = SLOT_CAPTION[index] ?? ROLE_CHIP[player.role]
  const artTitle = `${player.ign} — ${ROLE_CHIP[player.role]} ${team.name}`

  return (
    <motion.div
      ref={rootRef}
      className={`group relative w-full select-none pb-5 ${className ?? ''}`}
      whileHover={disabledInteraction || reduced ? undefined : { y: -5 }}
      transition={SPRING}
    >
      <button
        type="button"
        onClick={activate}
        disabled={disabledInteraction}
        aria-label={
          revealed
            ? `Buka detail ${player.ign}`
            : `Tempel kartu ${caption}, ${team.name}`
        }
        className="relative block aspect-[3/4] w-full overflow-visible rounded-[18px] text-left disabled:cursor-grab"
      >
        {!revealed ? (
          <span className="absolute inset-0 overflow-hidden rounded-[18px] border-[6px] border-white bg-gradient-to-br from-[#EDEDF2] to-[#C6C6D2] shadow-sticker">
            <AlbumLogo
              mono
              className="absolute left-1/2 top-[43%] h-[58%] w-[58%] -translate-x-1/2 -translate-y-1/2 text-[#1B0B3B] opacity-25"
            />
            <span className="absolute inset-x-0 bottom-3 text-center">
              <span className="label rounded-pill bg-[#1B0B3B] px-2.5 py-1 text-[7px] text-white">
                Tap to stick
              </span>
            </span>
          </span>
        ) : (
          <>
            {/* The clipping layer owns the card silhouette. It deliberately has
                no border: a border would shrink this span's padding box, so the
                artwork inside would resolve ART_BOX percentages against a
                smaller basis than the breakout layer (whose containing block is
                the full card) and the head would land offset. The white frame is
                drawn by the overlay below instead. */}
            <span className="absolute inset-0 overflow-hidden rounded-[18px] bg-white shadow-sticker">
              <span
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(110% 85% at 50% 12%, ${team.colors.primary}, ${team.colors.secondary} 68%, #08080d)`,
                }}
              />
              {photo ? (
                <img
                  src={photo}
                  alt={artTitle}
                  decoding="async"
                  draggable={false}
                  style={ART_BOX}
                  className="absolute w-full object-contain object-bottom"
                />
              ) : (
                <Portrait
                  seed={player.image || player.id}
                  colors={team.colors}
                  title={artTitle}
                  className="absolute inset-0 h-full w-full"
                />
              )}
              <span className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/85 via-black/28 to-transparent" />
            </span>

            {/* Transparent PNG head breakout. Shares ART_BOX with the layer
                above, so the two copies line up pixel-for-pixel and read as one
                continuous figure; only the slice above the card's top edge is
                kept, letting hair/head cross the white frame. */}
            {photo && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute z-20"
                style={{ ...ART_BOX, clipPath: BREAKOUT_CLIP }}
              >
                <img
                  src={photo}
                  alt=""
                  decoding="async"
                  draggable={false}
                  className="h-full w-full object-contain object-bottom"
                />
              </span>
            )}

            {/* Reassert the side/bottom frame above the body. The top edge is
                intentionally behind the breakout slice. */}
            <span
              aria-hidden="true"
              style={{ borderWidth: FRAME_PX }}
              className="pointer-events-none absolute inset-0 z-10 rounded-[18px] border-white"
            />

            <span className="absolute inset-x-2.5 bottom-3 z-30">
              <span className="label block truncate text-[7px] text-white/70">
                {player.jerseyNumber} · {player.realName}
              </span>
              <span className="display block truncate text-[clamp(15px,1.7vw,23px)] leading-tight text-white">
                {player.ign}
              </span>
            </span>
            {/* Solid, not backdrop-blur: a blur here forced a separate
                compositing pass per card and was a measurable cost with a dozen
                cards revealed at once, for an effect nobody can see on a dark
                chip. */}
            <span className="label absolute left-2.5 top-2.5 z-30 inline-flex items-center gap-1 rounded-pill bg-black/70 px-2 py-1 text-[7px] text-white">
              <LaneIcon role={player.role} className="h-2.5 w-2.5" />
              {ROLE_CHIP[player.role]}
            </span>
          </>
        )}
      </button>

      {revealed && (
        <div className="absolute -bottom-0.5 right-1 z-40">
          <button
            type="button"
            onClick={castFire}
            disabled={voting || disabledInteraction}
            aria-label={`Vote api untuk ${player.ign}. ${total} vote`}
            className="relative inline-flex min-h-7 items-center gap-1 rounded-full border-2 border-white bg-white px-2 py-1 text-[9px] font-extrabold tabular-nums text-ink shadow-[0_5px_14px_rgba(0,0,0,0.3)] transition-transform hover:scale-110 active:scale-95 disabled:opacity-70"
          >
            <span aria-hidden="true" className={voting ? 'animate-pulse' : ''}>🔥</span>
            {formatCount(total)}
            <AnimatePresence>
              {fires.map((id, i) => (
                <motion.span
                  key={id}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-0 text-base"
                  initial={{ opacity: 1, x: '-50%', y: 0, scale: 0.6 }}
                  animate={{
                    opacity: 0,
                    x: `${-48 + (i - 3.5) * 16}%`,
                    y: -45 - (i % 3) * 13,
                    scale: 1.25,
                    rotate: (i - 3) * 12,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8, delay: i * 0.035, ease: 'easeOut' }}
                >
                  🔥
                </motion.span>
              ))}
            </AnimatePresence>
          </button>
          {voteNote && (
            <span className="absolute bottom-9 right-0 whitespace-nowrap rounded-full bg-black/85 px-2 py-1 text-[8px] font-bold text-white">
              {voteNote}
            </span>
          )}
        </div>
      )}
    </motion.div>
  )
}

/**
 * Memoised so a re-render of the stage (team switch, entering arrange mode,
 * a sibling's reveal) does not re-render every card. Each card already
 * subscribes to exactly the store slices it needs, so the one that was tapped
 * updates on its own.
 */
export const StickerCard = memo(StickerCardImpl)
