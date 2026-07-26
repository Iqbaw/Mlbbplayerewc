import { memo, useId, useMemo } from 'react'
import type { TeamColors } from '@/data/types'
import { faceTraits } from './traits'
import { Head } from './Head'

type Props = {
  seed: string
  colors: TeamColors
  /** Accessible description. Rendered as an SVG <title>. */
  title: string
  className?: string
  /** Draw the team-coloured backdrop behind the figure. */
  backdrop?: boolean
}

/**
 * Original vector "bust shot". Nothing here is traced from a photograph — it
 * is a parametric flat illustration built from primitives and seeded per
 * player, so it is safe to ship and stable across devices.
 */
function PortraitImpl({ seed, colors, title, className, backdrop = true }: Props) {
  const uid = useId().replace(/:/g, '')
  const t = useMemo(() => faceTraits(seed), [seed])

  const JERSEY =
    'M22,404 C24,338 54,296 102,276 L124,268 C130,292 170,292 176,268 L198,276 C246,296 276,338 278,404 Z'

  return (
    <svg
      viewBox="0 0 300 400"
      className={className}
      role="img"
      aria-label={title}
      preserveAspectRatio="xMidYMax slice"
    >
      <title>{title}</title>
      <defs>
        <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={colors.primary} />
          <stop offset="100%" stopColor={colors.secondary} />
        </linearGradient>
        <linearGradient id={`kit${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors.secondary} />
          <stop offset="100%" stopColor="#08080C" />
        </linearGradient>
        <linearGradient id={`fade${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.42" />
        </linearGradient>
        <radialGradient id={`glow${uid}`} cx="0.5" cy="0.38" r="0.6">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`jersey${uid}`}>
          <path d={JERSEY} />
        </clipPath>
      </defs>

      {backdrop && (
        <g>
          <rect width="300" height="400" fill={`url(#bg${uid})`} />
          {/* Angular shards — same motif as the album backdrop, scaled down. */}
          <path d="M-20,300 L140,150 L120,400 L-20,400 Z" fill={colors.accent} opacity="0.12" />
          <path d="M300,60 L190,190 L300,250 Z" fill="#fff" opacity="0.08" />
          <path d="M0,0 L120,0 L0,120 Z" fill="#fff" opacity="0.06" />
          <circle cx="150" cy="150" r="132" fill={`url(#glow${uid})`} />
        </g>
      )}

      <g transform={`rotate(${t.lean} 150 260)`}>
        <path d={JERSEY} fill={`url(#kit${uid})`} />
        <g clipPath={`url(#jersey${uid})`}>
          {t.kit === 0 && (
            <>
              <path d="M-40,410 L120,250 L156,250 L-4,410 Z" fill={colors.primary} opacity="0.85" />
              <path d="M20,420 L180,260 L200,260 L40,420 Z" fill={colors.accent} opacity="0.7" />
            </>
          )}
          {t.kit === 1 && (
            <path
              d="M150,282 L300,392 L300,420 L150,318 L0,420 L0,392 Z"
              fill={colors.primary}
              opacity="0.9"
            />
          )}
          {t.kit === 2 && (
            <path
              d="M0,300 C60,272 240,272 300,300 L300,338 C240,308 60,308 0,338 Z"
              fill={colors.primary}
              opacity="0.85"
            />
          )}
          {t.kit === 3 && (
            <>
              <rect x="18" y="260" width="26" height="160" fill={colors.primary} opacity="0.85" />
              <rect x="256" y="260" width="26" height="160" fill={colors.primary} opacity="0.85" />
            </>
          )}
          <path
            d="M96,282 C120,300 180,300 204,282"
            fill="none"
            stroke="#000"
            strokeOpacity="0.28"
            strokeWidth="3"
          />
        </g>

        <path
          d="M118,264 C128,294 172,294 182,264 L192,269 C178,306 122,306 108,269 Z"
          fill={colors.accent}
        />

        <Head traits={t} colors={colors} />
      </g>

      {backdrop && <rect y="280" width="300" height="120" fill={`url(#fade${uid})`} />}
    </svg>
  )
}

export const Portrait = memo(PortraitImpl)
