import { memo, useId, useMemo } from 'react'
import type { TeamColors } from '@/data/types'
import { faceTraits } from './traits'
import { Head } from './Head'

type Props = {
  seed: string
  colors: TeamColors
  title: string
  className?: string
  /** Jersey number printed on the sleeve. */
  number?: number
}

/**
 * Full-body standing render for the landing page — the "cutout" that stands in
 * front of the headline. Transparent background by design so the type behind it
 * shows through, which is what sells the depth.
 *
 * Roughly eight heads tall. The shared <Head> is placed with a transform so the
 * face matches the player's card exactly.
 */
function HeroRenderImpl({ seed, colors, title, className, number }: Props) {
  const uid = useId().replace(/:/g, '')
  const t = useMemo(() => faceTraits(seed), [seed])

  // Maps the 300×400 head space onto this 460×1000 figure.
  const HEAD_SCALE = 0.88
  const headTransform = `translate(98 -5) scale(${HEAD_SCALE})`

  const TORSO =
    'M158,238 L196,225 C205,252 255,252 264,225 L302,238 C328,246 342,262 344,284 L326,430 L316,612 L144,612 L134,430 L116,284 C118,262 132,246 158,238 Z'

  return (
    <svg
      viewBox="0 0 460 1000"
      className={className}
      role="img"
      aria-label={title}
      preserveAspectRatio="xMidYMax meet"
    >
      <title>{title}</title>
      <defs>
        <linearGradient id={`torso${uid}`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor={colors.secondary} />
          <stop offset="55%" stopColor={colors.secondary} />
          <stop offset="100%" stopColor="#07070C" />
        </linearGradient>
        <linearGradient id={`pants${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#14131C" />
          <stop offset="100%" stopColor="#26242F" />
        </linearGradient>
        <radialGradient id={`shadow${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#000" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`torsoClip${uid}`}>
          <path d={TORSO} />
        </clipPath>
      </defs>

      {/* Contact shadow keeps the figure from floating. */}
      <ellipse cx="230" cy="968" rx="150" ry="26" fill={`url(#shadow${uid})`} />

      {/* ── Legs ──────────────────────────────────────────────────────── */}
      <g fill={`url(#pants${uid})`}>
        <path d="M152,600 L224,600 L218,830 L212,930 L166,930 L160,830 Z" />
        <path d="M236,600 L308,600 L300,830 L294,930 L248,930 L242,830 Z" />
      </g>
      <g fill={colors.primary} opacity="0.75">
        <rect x="156" y="640" width="7" height="250" rx="3.5" />
        <rect x="297" y="640" width="7" height="250" rx="3.5" />
      </g>

      {/* ── Shoes ─────────────────────────────────────────────────────── */}
      <g fill="#F2F2F5">
        <path d="M158,922 L216,922 L221,960 C222,971 213,977 200,977 L161,977 C151,977 147,970 149,960 Z" />
        <path d="M244,922 L302,922 L307,960 C308,971 299,977 286,977 L247,977 C237,977 233,970 235,960 Z" />
      </g>
      <g fill={colors.primary}>
        <rect x="149" y="962" width="73" height="9" rx="4" />
        <rect x="235" y="962" width="73" height="9" rx="4" />
      </g>

      {/* ── Torso ─────────────────────────────────────────────────────── */}
      <path d={TORSO} fill={`url(#torso${uid})`} />
      <g clipPath={`url(#torsoClip${uid})`}>
        <path d="M-20,470 L200,220 L252,220 L32,470 Z" fill={colors.primary} opacity="0.5" />
        <path d="M40,500 L260,250 L286,250 L66,500 Z" fill={colors.accent} opacity="0.35" />
        {/* Rim light down the right edge. */}
        <path d="M300,220 L360,220 L340,640 L312,640 Z" fill="#fff" opacity="0.1" />
      </g>

      {/* Collar */}
      <path
        d="M192,222 C202,258 258,258 268,222 L280,229 C266,274 194,274 180,229 Z"
        fill={colors.accent}
      />

      {/* ── Upper arms ────────────────────────────────────────────────── */}
      <g fill={`url(#torso${uid})`}>
        <path d="M150,244 C116,256 104,296 110,342 L122,436 L162,428 L152,332 C150,300 154,276 172,254 Z" />
        <path d="M310,244 C344,256 356,296 350,342 L338,436 L298,428 L308,332 C310,300 306,276 288,254 Z" />
      </g>

      {/* ── Crossed forearms ──────────────────────────────────────────── */}
      <g transform="rotate(-9 230 442)">
        <rect x="118" y="418" width="184" height="48" rx="24" fill={colors.secondary} />
        <rect x="118" y="418" width="184" height="16" rx="8" fill="#fff" opacity="0.08" />
        <rect x="286" y="420" width="58" height="44" rx="20" fill={t.skin} />
      </g>
      <g transform="rotate(7 230 486)">
        <rect x="158" y="462" width="184" height="48" rx="24" fill={colors.secondary} />
        <rect x="158" y="462" width="184" height="16" rx="8" fill="#fff" opacity="0.08" />
        <rect x="116" y="464" width="58" height="44" rx="20" fill={t.skin} />
      </g>

      {/* Sleeve number, the one place a squad number reads on a crossed-arm pose. */}
      {number !== undefined && (
        <text
          x="132"
          y="330"
          className="display"
          fontSize="52"
          fill="#fff"
          fillOpacity="0.9"
          textAnchor="middle"
          transform="rotate(-8 132 330)"
        >
          {number}
        </text>
      )}

      {/* ── Neck + head ───────────────────────────────────────────────── */}
      <path d="M203,180 L257,180 L257,240 L203,240 Z" fill={t.shadow} />
      <g transform={headTransform}>
        <Head traits={t} colors={colors} neck={false} />
      </g>
    </svg>
  )
}

export const HeroRender = memo(HeroRenderImpl)
