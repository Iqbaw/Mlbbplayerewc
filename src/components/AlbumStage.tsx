import { memo, useEffect, useRef } from 'react'
import { motion, type PanInfo } from 'framer-motion'
import type { CardLayout, LogoLayout, Team } from '@/data/types'
import { DEFAULT_LOGO_LAYOUT, clampLogoLayout } from '@/data/types'
import { clampLayout, defaultLayout } from '@/lib/layout'
import { staggerContainer, usePrefersReducedMotion } from '@/lib/motion'
import { useVoteStore } from '@/store/useVoteStore'
import { StickerCard } from './StickerCard'
import { TeamMark } from './art/TeamMark'

type Props = {
  team: Team
  onOpenDetail: (index: number) => void
  editing?: boolean
  layouts?: Record<string, CardLayout>
  onLayoutChange?: (playerId: string, layout: CardLayout) => void
  selectedId?: string | null
  onSelect?: (playerId: string) => void
  /** Admin-authored crest placement; falls back to the team's stored value. */
  logoLayout?: LogoLayout
  onLogoLayoutChange?: (layout: LogoLayout) => void
}

const slotVariant = {
  hidden: { opacity: 0, y: 28, scale: 0.92 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring' as const, stiffness: 260, damping: 24 },
  },
}

function AlbumStageImpl({
  team,
  onOpenDetail,
  editing = false,
  layouts = {},
  onLayoutChange,
  selectedId,
  onSelect,
  logoLayout,
  onLogoLayoutChange,
}: Props) {
  const reduced = usePrefersReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  const loadVotes = useVoteStore((state) => state.load)

  /* Fetch every counter for the team in one request. Doing this per card meant
     one HTTP round trip *and* one store commit per card (22 of each on a
     desktop+mobile render pass), which stalled the first interaction. */
  useEffect(() => {
    void loadVotes(team.players.map((player) => player.id))
  }, [loadVotes, team])

  const moved = (playerId: string, layout: CardLayout, info: PanInfo) => {
    const box = stageRef.current?.getBoundingClientRect()
    if (!box || !onLayoutChange) return
    onLayoutChange(
      playerId,
      clampLayout({
        ...layout,
        x: layout.x + (info.offset.x / box.width) * 100,
        y: layout.y + (info.offset.y / box.height) * 100,
      }),
    )
  }

  const logo = logoLayout ?? team.logoLayout ?? DEFAULT_LOGO_LAYOUT

  const movedLogo = (info: PanInfo) => {
    const box = stageRef.current?.getBoundingClientRect()
    if (!box || !onLogoLayoutChange) return
    onLogoLayoutChange(
      clampLogoLayout({
        ...logo,
        x: logo.x + (info.offset.x / box.width) * 100,
        y: logo.y + (info.offset.y / box.height) * 100,
      }),
    )
  }

  return (
    <>
      {/* Desktop/tablet is a design canvas. The values are percentages, so an
          authored composition survives every viewport without becoming random
          chaos. Each team's deterministic jitter makes the collage unique. */}
      <motion.div
        ref={stageRef}
        key={`${team.slug}-canvas`}
        variants={staggerContainer(reduced ? 0 : 0.035, reduced ? 0 : 0.08)}
        initial="hidden"
        animate="show"
        className="relative mx-auto hidden w-full max-w-[1320px] md:block"
        style={{ height: team.players.length > 11 ? '1050px' : 'calc(100dvh - 5.25rem)', minHeight: team.players.length > 11 ? '900px' : '470px', maxHeight: team.players.length > 11 ? undefined : '820px' }}
      >
        {/* The crest. Draggable in arrange mode, exactly like the cards.
            Three nested elements on purpose, each owning one transform:
            the outer one is what framer-motion drags, the middle one centres the
            mark on its authored point, and the inner one runs the idle float.
            Sharing one element would make drag, centring and float overwrite
            each other's `transform`. */}
        <motion.div
          drag={editing}
          dragConstraints={stageRef}
          dragElastic={0}
          dragMomentum={false}
          dragSnapToOrigin
          onDragEnd={(_event, info) => movedLogo(info)}
          className={[
            'absolute z-[1] touch-none',
            editing ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none',
          ].join(' ')}
          style={{ left: `${logo.x}%`, top: `${logo.y}%`, width: `${logo.w}%` }}
        >
          <div className="relative -translate-x-1/2 -translate-y-1/2">
            <motion.div
              className="w-full"
              animate={reduced || editing ? undefined : { y: [0, 7, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <TeamMark team={team} className="max-h-[220px] w-full" />
            </motion.div>
            {editing && (
              <span className="poster-label pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-pill bg-acid px-2 py-1 text-[8px] text-ink shadow-lg">
                Logo
              </span>
            )}
          </div>
        </motion.div>

        {team.players.map((player, index) => {
          const layout = layouts[player.id] ?? player.layout ?? defaultLayout(index, team.slug, player.id)
          const selected = selectedId === player.id
          return (
            <motion.div
              key={player.id}
              variants={slotVariant}
              drag={editing}
              dragConstraints={stageRef}
              dragElastic={0}
              dragMomentum={false}
              dragSnapToOrigin
              onPointerDown={() => editing && onSelect?.(player.id)}
              onDragEnd={(_event, info) => moved(player.id, layout, info)}
              className={[
                'absolute touch-none',
                editing ? 'cursor-grab active:cursor-grabbing' : '',
                selected ? 'rounded-[22px] ring-4 ring-acid ring-offset-4 ring-offset-black/30' : '',
              ].join(' ')}
              style={{
                left: `${layout.x}%`,
                top: `${layout.y}%`,
                width: team.players.length > 11
                  ? `${layout.w}%`
                  : `min(${layout.w}%, calc((100dvh - 8rem) * 0.3))`,
                rotate: `${layout.rotation}deg`,
                zIndex: layout.z,
              }}
            >
              <StickerCard
                team={team}
                player={player}
                index={index}
                onOpenDetail={onOpenDetail}
                disabledInteraction={editing}
              />
              {editing && (
                <span className="pointer-events-none absolute -left-2 -top-2 z-50 grid h-6 w-6 place-items-center rounded-full bg-acid text-[9px] font-black text-ink shadow-lg">
                  {index + 1}
                </span>
              )}
            </motion.div>
          )
        })}
      </motion.div>

      {/* A separately authored compact layout is more legible than shrinking
          desktop coordinates into a phone. Heads still break out of each card. */}
      <motion.div
        key={`${team.slug}-mobile`}
        variants={staggerContainer(reduced ? 0 : 0.04, 0.04)}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-x-3 gap-y-7 px-1 pt-3 md:hidden"
      >
        <motion.div variants={slotVariant} className="col-span-2 flex justify-center pb-2">
          <TeamMark team={team} className="h-28 w-32" />
        </motion.div>
        {team.players.map((player, index) => (
          <motion.div
            key={player.id}
            variants={slotVariant}
            onClick={() => editing && onSelect?.(player.id)}
            className={[
              index % 3 === 1 ? 'translate-y-5' : '',
              editing ? 'cursor-pointer rounded-[22px]' : '',
              editing && selectedId === player.id ? 'ring-4 ring-acid ring-offset-4 ring-offset-black/30' : '',
            ].join(' ')}
          >
            <StickerCard
              team={team}
              player={player}
              index={index}
              onOpenDetail={onOpenDetail}
              disabledInteraction={editing}
            />
          </motion.div>
        ))}
      </motion.div>
    </>
  )
}

export const AlbumStage = memo(AlbumStageImpl)
