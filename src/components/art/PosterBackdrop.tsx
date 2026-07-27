import { memo } from 'react'
import type { LandingSettings } from '@/data/types'

/**
 * The landing poster's backdrop, driven entirely by admin settings.
 *
 * `poster` keeps the authored composition — flat field, a green panel curving in
 * from the right, one bright shard — but every colour now comes from the CMS.
 * The other styles are escape hatches for an admin who wants something plainer
 * or a photograph.
 */

/** Mix a hex colour towards white (amount > 0) or black (amount < 0). */
function shade(hex: string, amount: number): string {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const value = Number.parseInt(full, 16)
  if (!Number.isFinite(value) || full.length !== 6) return hex

  const target = amount >= 0 ? 255 : 0
  const ratio = Math.min(1, Math.abs(amount))
  const channel = (shift: number) => {
    const base = (value >> shift) & 0xff
    return Math.round(base + (target - base) * ratio)
  }
  const to2 = (n: number) => n.toString(16).padStart(2, '0')
  return `#${to2(channel(16))}${to2(channel(8))}${to2(channel(0))}`
}

function PosterBackdropImpl({ settings }: { settings: LandingSettings }) {
  const { style, colorField, colorPanel, colorAccent, imageUrl, overlay } = settings

  const body = (() => {
    if (style === 'image' && imageUrl) {
      return (
        <img
          src={imageUrl}
          alt=""
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )
    }

    if (style === 'solid') {
      return <div className="absolute inset-0" style={{ background: colorField }} />
    }

    if (style === 'gradient') {
      return (
        <div
          className="absolute inset-0"
          style={{ background: `linear-gradient(160deg, ${colorField} 0%, ${colorPanel} 100%)` }}
        />
      )
    }

    // `poster` — and the fallback when `image` is selected without an upload.
    return (
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="poster-field" x1="0" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor={shade(colorField, 0.18)} />
            <stop offset="52%" stopColor={colorField} />
            <stop offset="100%" stopColor={shade(colorField, -0.08)} />
          </linearGradient>
          <linearGradient id="poster-panel" x1="0" y1="0.1" x2="1" y2="1">
            <stop offset="0%" stopColor={shade(colorPanel, -0.14)} />
            <stop offset="60%" stopColor={colorPanel} />
            <stop offset="100%" stopColor={shade(colorPanel, 0.16)} />
          </linearGradient>
          <radialGradient id="poster-ground" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor={shade(colorPanel, -0.62)} stopOpacity="0.28" />
            <stop offset="100%" stopColor={shade(colorPanel, -0.62)} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1000" height="1000" fill="url(#poster-field)" />

        {/* The signature curve — leftmost at mid-height, so it reads as a disc
            passing behind the figure rather than a diagonal. */}
        <path d="M1000,-20 L1000,1020 L636,1020 C566,700 562,330 656,-20 Z" fill="url(#poster-panel)" />

        {/* Bright shard: the one piece of asymmetry in the layout. Thrown out to
            the left so it lands on the field, where it can actually be seen. */}
        <path d="M666,368 L286,672 C486,656 606,566 684,470 Z" fill={colorAccent} opacity="0.95" />
        <path
          d="M664,432 C588,528 478,592 372,650 C506,636 606,578 676,498 Z"
          fill={shade(colorAccent, 0.34)}
          opacity="0.4"
        />

        {/* Grounds the figure without drawing a hard shadow. */}
        <ellipse cx="500" cy="985" rx="330" ry="70" fill="url(#poster-ground)" />
      </svg>
    )
  })()

  return (
    <div className="absolute inset-0" aria-hidden="true">
      {body}
      {overlay > 0 && (
        <div className="absolute inset-0 bg-black" style={{ opacity: Math.min(1, overlay) }} />
      )}
    </div>
  )
}

export const PosterBackdrop = memo(PosterBackdropImpl)
