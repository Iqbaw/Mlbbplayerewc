import { memo, useId, useMemo } from 'react'
import type { TeamColors } from '@/data/types'
import { intRange, makeRng } from '@/lib/rng'

type Props = {
  seed: string
  colors: TeamColors
  className?: string
}

/**
 * The oversized organic shards behind an album page. Four hand-authored
 * compositions, picked by team seed, so switching teams changes the shape of
 * the page and not just its hue.
 */
const COMPOSITIONS: string[][] = [
  [
    'M-120,240 C160,80 420,300 760,120 C1100,-60 1360,180 1620,60 L1620,-160 L-120,-160 Z',
    'M-160,980 C220,760 520,1020 900,820 C1240,640 1480,860 1720,720 L1720,1160 L-160,1160 Z',
    'M980,300 C1180,180 1420,320 1540,240 L1600,520 C1400,600 1160,480 1000,560 Z',
  ],
  [
    'M-200,120 L620,-120 L900,300 L120,520 Z',
    'M760,540 L1660,240 L1740,760 L900,1000 Z',
    'M-240,700 L420,560 L640,980 L-140,1120 Z',
  ],
  [
    'M-160,-80 C300,60 260,420 600,520 C940,620 1200,380 1660,520 L1660,-160 L-160,-160 Z',
    'M-160,1160 C240,900 640,1120 1000,900 C1300,720 1480,880 1720,780 L1720,1160 Z',
    'M300,300 a260,220 0 1,0 1,0 Z',
  ],
  [
    'M-180,420 C120,180 380,600 700,360 C980,150 1180,520 1680,300 L1680,-160 L-180,-160 Z',
    'M120,1160 C260,860 700,1000 940,760 C1180,520 1460,700 1720,540 L1720,1160 Z',
    'M1180,60 L1560,-40 L1660,360 L1240,440 Z',
  ],
]

function BrushBackdropImpl({ seed, colors, className }: Props) {
  const uid = useId().replace(/:/g, '')
  const shapes = useMemo(() => {
    const rng = makeRng(`backdrop:${seed}`)
    return COMPOSITIONS[intRange(rng, 0, COMPOSITIONS.length - 1)]
  }, [seed])

  return (
    <svg
      viewBox="0 0 1600 1000"
      className={className}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`base${uid}`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor={colors.primary} />
          <stop offset="72%" stopColor={colors.primary} />
          <stop offset="100%" stopColor={colors.accent} />
        </linearGradient>
        <linearGradient id={`shard${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.secondary} stopOpacity="0.88" />
          <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.42" />
        </linearGradient>
        <radialGradient id={`spot${uid}`} cx="0.5" cy="0.42" r="0.62">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1600" height="1000" fill={`url(#base${uid})`} />
      <path d={shapes[0]} fill={`url(#shard${uid})`} opacity="0.58" />
      <path d={shapes[1]} fill={colors.secondary} opacity="0.38" />
      <path d={shapes[2]} fill={colors.accent} opacity="0.24" />
      <rect width="1600" height="1000" fill={`url(#spot${uid})`} />
    </svg>
  )
}

export const BrushBackdrop = memo(BrushBackdropImpl)
