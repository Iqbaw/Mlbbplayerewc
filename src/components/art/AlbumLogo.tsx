import { memo, useId } from 'react'

type Props = {
  className?: string
  /** Renders flat and monochrome — used as the empty-slot watermark. */
  mono?: boolean
  title?: string
}

/**
 * The album's own mark: a die-cut disc with a starburst, "26" in the middle and
 * a rotating-style tick ring. Entirely original — it is not, and does not
 * imitate, any tournament or publisher logo.
 */
function AlbumLogoImpl({ className, mono = false, title }: Props) {
  const uid = useId().replace(/:/g, '')
  const stroke = mono ? 'currentColor' : '#fff'

  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title && <title>{title}</title>}
      {!mono && (
        <defs>
          <linearGradient id={`al${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00E5FF" />
            <stop offset="55%" stopColor="#7B5CFF" />
            <stop offset="100%" stopColor="#FF2E88" />
          </linearGradient>
        </defs>
      )}

      <circle cx="100" cy="100" r="94" fill={mono ? 'currentColor' : `url(#al${uid})`} opacity={mono ? 0.16 : 1} />
      <circle cx="100" cy="100" r="94" fill="none" stroke={stroke} strokeWidth="4" opacity={mono ? 0.4 : 0.9} />
      <circle cx="100" cy="100" r="78" fill="#0A0A0F" opacity={mono ? 0.12 : 0.9} />

      {/* Twelve ticks: the "album spine" ring. */}
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i}
          x="98"
          y="10"
          width="4"
          height="14"
          rx="2"
          fill={stroke}
          opacity={mono ? 0.35 : 0.75}
          transform={`rotate(${i * 30} 100 100)`}
        />
      ))}

      {/* Starburst behind the numerals. */}
      <path
        d="M100,34 L112,80 L158,68 L124,100 L158,132 L112,120 L100,166 L88,120 L42,132 L76,100 L42,68 L88,80 Z"
        fill={stroke}
        opacity={mono ? 0.18 : 0.18}
      />

      <text
        x="100"
        y="127"
        className="display"
        fontSize="76"
        fill={stroke}
        opacity={mono ? 0.55 : 1}
        textAnchor="middle"
        letterSpacing="-2"
      >
        26
      </text>
    </svg>
  )
}

export const AlbumLogo = memo(AlbumLogoImpl)
