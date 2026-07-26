import { memo, useId, useMemo } from 'react'
import type { TeamColors } from '@/data/types'
import { intRange, makeRng } from '@/lib/rng'

type Props = {
  seed: string
  label: string
  colors: TeamColors
  className?: string
  /** Hides the crest from the a11y tree when a sibling already names the team. */
  decorative?: boolean
}

const OUTLINES = [
  // shield
  'M100,6 L190,40 L190,118 C190,170 148,200 100,214 C52,200 10,170 10,118 L10,40 Z',
  // hexagon
  'M100,6 L186,54 L186,166 L100,214 L14,166 L14,54 Z',
  // rounded disc with a flat top
  'M100,6 L182,30 C190,90 186,158 100,214 C14,158 10,90 18,30 Z',
  // spade / kite
  'M100,4 C140,44 192,72 192,124 C192,172 150,214 100,214 C50,214 8,172 8,124 C8,72 60,44 100,4 Z',
]

/**
 * Original team crest, generated from a seed. Deliberately abstract — chevrons,
 * wings, bolts and initials — so it evokes an esports badge without resembling
 * any real organisation's protected mark.
 */
function TeamCrestImpl({ seed, label, colors, className, decorative }: Props) {
  const uid = useId().replace(/:/g, '')
  const { outline, motif, ticks } = useMemo(() => {
    const rng = makeRng(`crest:${seed}`)
    return {
      outline: OUTLINES[intRange(rng, 0, OUTLINES.length - 1)],
      motif: intRange(rng, 0, 3),
      ticks: intRange(rng, 8, 14),
    }
  }, [seed])

  // Up to four characters fit; the size steps down so "FLCM" and "TS" both
  // fill the badge without spilling out of it.
  const initials = label.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase()
  const initialsSize = [68, 68, 68, 56, 44][initials.length] ?? 56

  return (
    <svg
      viewBox="0 0 200 220"
      className={className}
      role={decorative ? 'presentation' : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `Lambang tim ${label}`}
    >
      {!decorative && <title>{`Lambang tim ${label}`}</title>}
      <defs>
        <linearGradient id={`cg${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={colors.primary} />
          <stop offset="100%" stopColor={colors.secondary} />
        </linearGradient>
        <clipPath id={`cc${uid}`}>
          <path d={outline} />
        </clipPath>
      </defs>

      <path d={outline} fill="#0A0A0F" transform="translate(0 5)" opacity="0.55" />
      <path d={outline} fill={`url(#cg${uid})`} />

      <g clipPath={`url(#cc${uid})`}>
        {motif === 0 && (
          <g fill={colors.accent} opacity="0.9">
            <path d="M100,42 L152,96 L128,96 L100,66 L72,96 L48,96 Z" />
            <path d="M100,88 L152,142 L128,142 L100,112 L72,142 L48,142 Z" opacity="0.55" />
          </g>
        )}
        {motif === 1 && (
          <g fill={colors.accent} opacity="0.85">
            <path d="M100,34 L114,74 L156,74 L122,98 L135,138 L100,113 L65,138 L78,98 L44,74 L86,74 Z" />
          </g>
        )}
        {motif === 2 && (
          <g fill={colors.accent} opacity="0.8">
            <path d="M96,30 L60,110 L92,110 L78,180 L142,92 L106,92 L128,30 Z" />
          </g>
        )}
        {motif === 3 && (
          <g fill={colors.accent} opacity="0.75">
            <path d="M8,80 C42,54 66,58 88,86 L74,104 C56,84 38,82 8,100 Z" />
            <path d="M192,80 C158,54 134,58 112,86 L126,104 C144,84 162,82 192,100 Z" />
          </g>
        )}

        {/* Tick ring along the top edge — a badge tell that costs almost nothing. */}
        {Array.from({ length: ticks }, (_, i) => (
          <rect
            key={i}
            x="98.5"
            y="8"
            width="3"
            height="10"
            fill="#fff"
            opacity="0.35"
            transform={`rotate(${(i - (ticks - 1) / 2) * 11} 100 118)`}
          />
        ))}

        <path d="M0,150 L200,120 L200,160 L0,190 Z" fill="#0A0A0F" opacity="0.35" />
      </g>

      <path d={outline} fill="none" stroke="#fff" strokeWidth="6" strokeOpacity="0.92" />
      <path d={outline} fill="none" stroke="#0A0A0F" strokeWidth="1.5" strokeOpacity="0.5" />

      <text
        x="100"
        y="152"
        className="display"
        fontSize={initialsSize}
        fill="#fff"
        textAnchor="middle"
        letterSpacing="1"
      >
        {initials}
      </text>
    </svg>
  )
}

export const TeamCrest = memo(TeamCrestImpl)
