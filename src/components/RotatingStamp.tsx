import { memo, useId } from 'react'

type Props = {
  className?: string
  /** Repeated around the ring. Keep it short — it tiles four times. */
  word?: string
}

/**
 * The spinning "SWAP · SWAP · SWAP" seal. The ring itself rotates (CSS
 * animation, GPU-composited, 14s) while the arrow glyph in the middle stays
 * upright. Reduced-motion users get the same seal, standing still.
 */
function RotatingStampImpl({ className, word = 'SWAP' }: Props) {
  const uid = useId().replace(/:/g, '')
  const ring = ` ${word} · `.repeat(4)

  return (
    <div className={`relative ${className ?? ''}`} aria-hidden="true">
      <svg viewBox="0 0 200 200" className="h-full w-full motion-safe:animate-spin-slow">
        <defs>
          <path
            id={`ring${uid}`}
            d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0"
            fill="none"
          />
        </defs>
        <text
          className="font-ui"
          fontSize="19"
          fontWeight="800"
          letterSpacing="4.2"
          fill="currentColor"
        >
          <textPath href={`#ring${uid}`} startOffset="0">
            {ring}
          </textPath>
        </text>
      </svg>

      {/* Two-way arrow, held still in the centre. */}
      <svg
        viewBox="0 0 48 48"
        className="absolute left-1/2 top-1/2 h-[38%] w-[38%] -translate-x-1/2 -translate-y-1/2"
      >
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 18h30l-8-8" />
          <path d="M40 30H10l8 8" />
        </g>
      </svg>
    </div>
  )
}

export const RotatingStamp = memo(RotatingStampImpl)
