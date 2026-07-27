import type { CardLayout, Player } from '@/data/types'
import { makeRng } from './rng'

const BASE: CardLayout[] = [
  { x: 2, y: 18, w: 13.5, rotation: -1.5, z: 2 },
  { x: 18, y: 10, w: 13.5, rotation: 1.4, z: 3 },
  { x: 34, y: 2, w: 13.5, rotation: -0.8, z: 4 },
  { x: 68, y: 2, w: 13.5, rotation: 1.2, z: 4 },
  { x: 84, y: 14, w: 13.5, rotation: -1.1, z: 2 },
  { x: 3, y: 50, w: 13.5, rotation: 0.9, z: 5 },
  { x: 20, y: 44, w: 13.5, rotation: -1.3, z: 6 },
  { x: 36, y: 55, w: 13.5, rotation: 0.7, z: 7 },
  { x: 52, y: 49, w: 13.5, rotation: -0.5, z: 7 },
  { x: 69, y: 43, w: 13.5, rotation: 1.2, z: 6 },
  { x: 85, y: 50, w: 13.5, rotation: -0.7, z: 5 },
]

/** Stable visual randomness: each team gets a slightly different neat collage. */
export function defaultLayout(index: number, teamSlug: string, playerId: string): CardLayout {
  if (index < BASE.length) {
    const base = BASE[index]
    const rng = makeRng(`layout:${teamSlug}:${playerId}`)
    return {
      x: base.x + (rng() - 0.5) * 2.4,
      y: base.y + (rng() - 0.5) * 2.8,
      w: base.w,
      rotation: base.rotation + (rng() - 0.5) * 2.4,
      z: base.z,
    }
  }
  const col = (index - BASE.length) % 6
  return { x: 2 + col * 16.4, y: 80, w: 13.5, rotation: col % 2 ? 1 : -1, z: index + 1 }
}

export function withDefaultLayouts<T extends Player>(players: T[], teamSlug: string): T[] {
  return players.map((player, index) => ({
    ...player,
    layout: player.layout ?? defaultLayout(index, teamSlug, player.id),
  }))
}

export function clampLayout(layout: CardLayout): CardLayout {
  const w = Math.min(22, Math.max(8, layout.w))
  return {
    x: Math.min(100 - w, Math.max(0, layout.x)),
    y: Math.min(82, Math.max(-4, layout.y)),
    w,
    rotation: Math.min(12, Math.max(-12, layout.rotation)),
    z: Math.min(99, Math.max(1, Math.round(layout.z))),
  }
}
