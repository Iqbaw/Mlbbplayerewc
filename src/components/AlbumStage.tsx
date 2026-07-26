import { memo, type CSSProperties } from 'react'
import { motion } from 'framer-motion'
import type { Team } from '@/data/types'
import { SLOT_CAPTION } from '@/data/types'
import { staggerContainer, usePrefersReducedMotion } from '@/lib/motion'
import { StickerCard } from './StickerCard'
import { TeamCrest } from './art/TeamCrest'

type Props = {
  team: Team
  onOpenDetail: (index: number) => void
}

/**
 * Per-slot vertical offset and tilt. Fixed values (not random) so a given slot
 * always sits in the same place — the composition is part of the design, and a
 * card that jumped on every render would be unusable.
 *
 * Reads as a team photo: back row of four flanking the crest, front row of
 * seven. Offsets are only applied from `md` up; below that the stage becomes a
 * plain two-column grid and only the tilt survives.
 */
const SCATTER: ReadonlyArray<{ dy: number; rot: number }> = [
  { dy: 0, rot: -3.2 }, //  0 EXP
  { dy: 24, rot: 2.4 }, //  1 JUNGLE
  { dy: 20, rot: -1.8 }, //  2 MID
  { dy: -4, rot: 3.6 }, //  3 GOLD
  { dy: 14, rot: -2.6 }, //  4 ROAM
  { dy: -6, rot: 1.9 }, //  5 SUB 1
  { dy: 18, rot: -3.8 }, //  6 SUB 2
  { dy: 2, rot: 2.8 }, //  7 SUB 3
  { dy: 22, rot: -1.4 }, //  8 COACH
  { dy: -2, rot: 3.1 }, //  9 ANALYST
  { dy: 12, rot: -2.2 }, // 10 LEGEND
]

/** Back row, split either side of the crest. */
const TOP_LEFT = [0, 1] as const
const TOP_RIGHT = [2, 3] as const
const BOTTOM_ROW = [4, 5, 6, 7, 8, 9, 10] as const

const slotVariant = {
  hidden: { opacity: 0, y: 34, scale: 0.9 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring' as const, stiffness: 260, damping: 22 },
  },
}

function Slot({
  team,
  index,
  span,
  onOpenDetail,
}: {
  team: Team
  index: number
  span: string
  onOpenDetail: (index: number) => void
}) {
  const player = team.players[index]
  if (!player) return null
  const { dy, rot } = SCATTER[index] ?? { dy: 0, rot: 0 }

  return (
    <motion.div
      variants={slotVariant}
      className={`col-span-1 md:translate-y-[var(--dy)] md:px-2 ${span}`}
      style={{ '--dy': `${dy}px` } as CSSProperties}
    >
      <div style={{ rotate: `${rot}deg` }}>
        <StickerCard team={team} player={player} index={index} onOpenDetail={onOpenDetail} />
      </div>
      <p className="label mt-2 text-center text-[8px] text-white/45">{SLOT_CAPTION[index]}</p>
    </motion.div>
  )
}

function AlbumStageImpl({ team, onOpenDetail }: Props) {
  const reduced = usePrefersReducedMotion()

  return (
    <motion.div
      key={team.slug}
      variants={staggerContainer(reduced ? 0 : 0.04, reduced ? 0 : 0.08)}
      initial="hidden"
      animate="show"
      /*
       * 35 columns is the least common multiple of the two row shapes: the back
       * row is 5 × span-7, the front row is 7 × span-5. Gutters come from cell
       * padding rather than grid gap, because 34 gaps would eat the row.
       */
      className="mx-auto grid w-full max-w-[1240px] grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-[repeat(35,minmax(0,1fr))] md:gap-x-0 md:gap-y-8"
    >
      {TOP_LEFT.map((i) => (
        <Slot key={i} team={team} index={i} span="md:col-span-7" onOpenDetail={onOpenDetail} />
      ))}

      {/*
       * Crest — literally between JUNGLER and MID LANE in DOM order, which is
       * what puts it dead centre of the back row. Hidden below `md`, where the
       * page header carries it instead.
       */}
      <motion.div
        variants={slotVariant}
        className="hidden md:col-span-7 md:flex md:items-center md:justify-center md:px-2"
      >
        <motion.div
          animate={reduced ? undefined : { y: [-5, 5, -5] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          className="w-full max-w-[190px]"
        >
          <TeamCrest
            seed={team.crest || team.slug}
            label={team.shortName}
            colors={team.colors}
            decorative
            className="h-auto w-full drop-shadow-[0_18px_36px_rgba(0,0,0,0.55)]"
          />
        </motion.div>
      </motion.div>

      {TOP_RIGHT.map((i) => (
        <Slot key={i} team={team} index={i} span="md:col-span-7" onOpenDetail={onOpenDetail} />
      ))}

      {BOTTOM_ROW.map((i) => (
        <Slot key={i} team={team} index={i} span="md:col-span-5" onOpenDetail={onOpenDetail} />
      ))}
    </motion.div>
  )
}

export const AlbumStage = memo(AlbumStageImpl)
