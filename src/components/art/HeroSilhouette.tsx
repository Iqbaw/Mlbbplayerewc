import { memo, useMemo } from 'react'
import { hashString } from '@/lib/rng'

type Props = {
  /** Hero name — only used to choose a silhouette deterministically. */
  hero: string
  className?: string
}

/**
 * Abstract "signature hero" silhouettes for the bottom-right of a collected
 * card. These are invented archetypes (mage, marksman, tank, assassin, beast,
 * lancer) rather than depictions of any specific licensed character — the point
 * is a shape that reads as *a* hero at 12% opacity.
 */
const SHAPES: string[] = [
  // Mage — hooded, staff, trailing robe.
  'M96,20 C74,20 60,38 62,60 L52,196 L104,196 L112,120 L128,196 L146,196 L128,64 C126,36 114,20 96,20 Z M150,12 L158,12 L150,196 L142,196 Z M154,4 a12,12 0 1,0 0.1,0 Z',
  // Marksman — braced stance, longbow.
  'M84,16 a22,22 0 1,0 0.1,0 Z M62,60 L110,60 L124,116 L112,196 L88,196 L80,140 L70,196 L48,196 L54,112 Z M148,24 C176,60 176,140 148,176 L140,170 C164,138 164,62 140,30 Z',
  // Tank — pauldrons, tower shield, hammer.
  'M92,14 a24,24 0 1,0 0.1,0 Z M50,58 L134,58 L142,104 L128,196 L58,196 L44,104 Z M30,66 L74,52 L74,150 L30,138 Z M152,40 L176,40 L176,88 L152,88 Z M160,88 L168,88 L168,196 L160,196 Z',
  // Assassin — crouched, twin blades.
  'M104,22 a20,20 0 1,0 0.1,0 Z M74,62 L132,58 L146,110 L128,146 L142,196 L96,196 L82,150 L58,190 L34,176 L64,116 Z M148,52 L176,24 L184,32 L156,60 Z M52,52 L24,24 L16,32 L44,60 Z',
  // Beast — horned, four-legged crouch.
  'M60,54 C60,30 84,16 110,16 C140,16 162,34 162,60 L154,96 L64,96 Z M46,22 L68,50 L54,56 Z M172,22 L152,52 L166,58 Z M60,96 L164,96 L176,150 L162,196 L142,196 L146,150 L74,150 L78,196 L58,196 L44,150 Z',
  // Lancer — winged, spear raised.
  'M100,18 a22,22 0 1,0 0.1,0 Z M70,62 L130,62 L142,120 L126,196 L74,196 L58,120 Z M22,66 C50,70 62,90 64,116 C40,110 26,92 22,66 Z M178,66 C174,92 160,110 136,116 C138,90 150,70 178,66 Z M158,4 L170,10 L86,196 L74,190 Z',
]

function HeroSilhouetteImpl({ hero, className }: Props) {
  const d = useMemo(() => SHAPES[hashString(hero.toLowerCase()) % SHAPES.length], [hero])
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" focusable="false">
      <path d={d} fill="currentColor" />
    </svg>
  )
}

export const HeroSilhouette = memo(HeroSilhouetteImpl)
