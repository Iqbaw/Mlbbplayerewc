import { memo, useId } from 'react'

type Props = {
  className?: string
  title?: string
}

/**
 * Original championship trophy: a faceted cup on a stepped plinth. Designed to
 * be spun on the Y axis by its parent, so the left/right faceting is what sells
 * the 3D read as it turns.
 */
function TrophyImpl({ className, title = 'Trofi juara album' }: Props) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 240 320" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <defs>
        <linearGradient id={`gold${uid}`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#7A5A12" />
          <stop offset="26%" stopColor="#FFD200" />
          <stop offset="48%" stopColor="#FFF3B0" />
          <stop offset="70%" stopColor="#FFC300" />
          <stop offset="100%" stopColor="#8A6510" />
        </linearGradient>
        <linearGradient id={`plinth${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1B0B3B" />
          <stop offset="50%" stopColor="#3A1D74" />
          <stop offset="100%" stopColor="#160828" />
        </linearGradient>
        <radialGradient id={`halo${uid}`} cx="0.5" cy="0.4" r="0.5">
          <stop offset="0%" stopColor="#FFD200" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#FFD200" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="120" cy="130" r="118" fill={`url(#halo${uid})`} />

      {/* Handles */}
      <path
        d="M56,72 C18,74 12,132 54,146 L54,124 C36,116 38,92 58,92 Z"
        fill={`url(#gold${uid})`}
      />
      <path
        d="M184,72 C222,74 228,132 186,146 L186,124 C204,116 202,92 182,92 Z"
        fill={`url(#gold${uid})`}
      />

      {/* Cup */}
      <path
        d="M54,56 L186,56 L182,120 C178,168 154,196 120,204 C86,196 62,168 58,120 Z"
        fill={`url(#gold${uid})`}
      />
      {/* Facets — the edges that catch light while spinning. */}
      <path d="M120,56 L120,204 C104,199 92,188 84,172 L96,56 Z" fill="#fff" opacity="0.16" />
      <path d="M144,56 L156,172 C148,188 136,199 120,204 L120,56 Z" fill="#000" opacity="0.14" />

      <rect x="46" y="44" width="148" height="18" rx="6" fill={`url(#gold${uid})`} />
      <rect x="46" y="44" width="148" height="6" rx="3" fill="#fff" opacity="0.35" />

      {/* Star medallion */}
      <path
        d="M120,88 L131,120 L165,120 L138,140 L148,172 L120,152 L92,172 L102,140 L75,120 L109,120 Z"
        fill="#1B0B3B"
        opacity="0.75"
      />

      {/* Stem + plinth */}
      <path d="M106,204 L134,204 L138,240 L102,240 Z" fill={`url(#gold${uid})`} />
      <rect x="66" y="240" width="108" height="26" rx="6" fill={`url(#plinth${uid})`} />
      <rect x="48" y="266" width="144" height="30" rx="8" fill={`url(#plinth${uid})`} />
      <rect x="48" y="266" width="144" height="7" rx="3.5" fill="#fff" opacity="0.14" />
      <rect x="74" y="274" width="92" height="4" rx="2" fill="#FFD200" opacity="0.7" />
    </svg>
  )
}

export const Trophy = memo(TrophyImpl)
