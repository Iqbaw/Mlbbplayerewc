import { intRange, makeRng, pick, range } from '@/lib/rng'

/**
 * Every human figure in this app is drawn from scratch as vector geometry —
 * there are no photographs and no third-party artwork anywhere in the build.
 * A player's traits are derived deterministically from their seed string, so
 * the same player always looks the same on every device, and a maintainer can
 * reroll a face just by changing that one string in `roster.json`.
 */

export const SKIN_TONES = [
  '#F6D2B4',
  '#EFBF98',
  '#E0A87C',
  '#C98B5F',
  '#AC7048',
  '#8A5535',
  '#6B4027',
] as const

export const HAIR_COLORS = [
  '#100E0D',
  '#1E1712',
  '#33241A',
  '#4E3626',
  '#7A5432',
  '#C99B54',
  '#E6E2DE',
  '#FF2E88',
  '#00E5FF',
  '#7B2CFF',
  '#22FF88',
] as const

export type HairStyle = 'buzz' | 'spike' | 'curtain' | 'volume' | 'bun' | 'bowl' | 'cap'

export const HAIR_STYLES: HairStyle[] = ['buzz', 'spike', 'curtain', 'volume', 'bun', 'bowl', 'cap']

export type FaceTraits = {
  skin: string
  shadow: string
  hair: string
  hairStyle: HairStyle
  headset: boolean
  brows: number
  eyeTilt: number
  jaw: number
  facialHair: 'none' | 'stubble' | 'goatee'
  /** Which of the jersey pattern variants to print on the kit. */
  kit: number
  /** Small rotation so a row of cards never looks mechanically aligned. */
  lean: number
}

function shade(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount))
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount))
  const b = Math.max(0, Math.min(255, (n & 255) + amount))
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

export function faceTraits(seed: string): FaceTraits {
  const rng = makeRng(`face:${seed}`)
  const skin = pick(rng, SKIN_TONES)
  // Bright dye jobs should stay rare or every team looks like a rave.
  const hairRoll = rng()
  const naturalHair = HAIR_COLORS.slice(0, 7)
  const hair = hairRoll < 0.82 ? pick(rng, naturalHair) : pick(rng, HAIR_COLORS.slice(7))

  return {
    skin,
    shadow: shade(skin, -34),
    hair,
    hairStyle: pick(rng, HAIR_STYLES),
    headset: rng() < 0.45,
    brows: intRange(rng, 0, 2),
    eyeTilt: range(rng, -4, 4),
    jaw: range(rng, 0.92, 1.08),
    facialHair: rng() < 0.68 ? 'none' : rng() < 0.6 ? 'stubble' : 'goatee',
    kit: intRange(rng, 0, 3),
    lean: range(rng, -2.5, 2.5),
  }
}

/**
 * Hair silhouettes, all authored in the same head coordinate space
 * (head spans x 100→200, crown at y 84, chin at y 216).
 */
export function hairPath(style: HairStyle): string[] {
  switch (style) {
    case 'buzz':
      return [
        'M100,150 C100,108 121,86 150,86 C179,86 200,108 200,150 C198,132 184,118 150,118 C116,118 102,132 100,150 Z',
      ]
    case 'spike':
      return [
        'M99,148 C99,106 121,84 150,84 C179,84 201,106 201,148 L193,120 L185,142 L173,106 L161,134 L150,100 L139,133 L127,105 L116,140 L107,117 Z',
      ]
    case 'curtain':
      return [
        'M97,154 C97,104 120,83 150,83 C180,83 203,104 203,154 C201,126 191,111 175,108 C166,124 157,129 150,129 C143,129 134,124 125,108 C109,111 99,126 97,154 Z',
      ]
    case 'volume':
      return [
        'M101,142 C97,98 124,74 156,77 C190,80 208,102 202,132 C194,110 176,99 148,102 C124,105 108,120 101,142 Z',
        'M186,96 C204,104 210,124 204,144 C204,120 196,106 186,96 Z',
      ]
    case 'bun':
      return [
        'M99,150 C99,104 121,84 150,84 C179,84 201,104 201,150 C199,128 185,114 150,114 C115,114 101,128 99,150 Z',
        'M150,58 m-19,0 a19,19 0 1,0 38,0 a19,19 0 1,0 -38,0',
      ]
    case 'bowl':
      return [
        'M96,152 C96,101 118,81 150,81 C182,81 204,101 204,152 L204,134 C186,144 114,144 96,134 Z',
      ]
    case 'cap':
    default:
      return [
        // Crown + brim, drawn as a kit-coloured cap rather than hair.
        'M100,132 C100,96 122,78 150,78 C178,78 200,96 200,132 L100,132 Z',
        'M96,132 L212,132 C212,146 196,150 168,148 L100,144 Z',
      ]
  }
}

export const CAP_STYLE: HairStyle = 'cap'
