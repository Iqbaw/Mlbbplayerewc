import { memo } from 'react'
import type { Role } from '@/data/types'

type Props = {
  role: Role
  className?: string
}

/**
 * Lane / staff glyphs. Drawn on a 24×24 grid with chunky strokes so they stay
 * legible at the 12px used inside a role chip. Always decorative — the chip
 * next to them carries the text.
 */
function LaneIconImpl({ role, className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      {role === 'EXP' && (
        <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M4 20 L17 7" />
          <path d="M20 4 L17 7 L20 7 Z" fill="currentColor" />
          <path d="M20 20 L7 7" />
          <path d="M4 4 L7 7 L4 7 Z" fill="currentColor" />
        </g>
      )}
      {role === 'JUNGLE' && (
        <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M5 19 C8 12 12 7 19 5" />
          <path d="M9 19 C11 13 14 9 19 9" />
          <path d="M13 19 C14 15 16 13 19 13" />
        </g>
      )}
      {role === 'MID' && (
        <g fill="currentColor">
          <path d="M12 2 L15 9 L22 12 L15 15 L12 22 L9 15 L2 12 L9 9 Z" />
        </g>
      )}
      {role === 'GOLD' && (
        <g>
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="12" cy="12" r="4.2" fill="currentColor" />
        </g>
      )}
      {role === 'ROAM' && (
        <path
          d="M12 2 L21 6 V12 C21 17 17 20.6 12 22 C7 20.6 3 17 3 12 V6 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {role === 'SUB' && (
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M4 9 H17 L14 6" />
          <path d="M20 15 H7 L10 18" />
        </g>
      )}
      {role === 'COACH' && (
        <g stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" fill="none">
          <rect x="4" y="3" width="16" height="18" rx="2.5" />
          <path d="M8 8 H16 M8 12 H16 M8 16 H13" strokeLinecap="round" />
        </g>
      )}
      {role === 'MANAGER' && (
        <g stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" fill="none">
          <rect x="3" y="7" width="18" height="13" rx="2.5" />
          <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" strokeLinecap="round" />
        </g>
      )}
      {role === 'ANALYST' && (
        <g fill="currentColor">
          <rect x="3" y="13" width="4" height="8" rx="1.4" />
          <rect x="10" y="8" width="4" height="13" rx="1.4" />
          <rect x="17" y="3" width="4" height="18" rx="1.4" />
        </g>
      )}
    </svg>
  )
}

export const LaneIcon = memo(LaneIconImpl)
