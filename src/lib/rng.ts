/**
 * Deterministic randomness. Every piece of generated artwork in this app —
 * portraits, crests, hero silhouettes, scatter jitter — derives from a string
 * seed, so the same player always renders the same way on every device and
 * across reloads. Nothing here is cryptographic; it just needs to be stable.
 */

/** FNV-1a, 32-bit. */
export function hashString(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** mulberry32 — small, fast, good enough spread for visual variation. */
export function makeRng(seed: string | number) {
  let a = typeof seed === 'string' ? hashString(seed) : seed >>> 0
  return function next(): number {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length) % list.length]
}

/** Inclusive-exclusive float in [min, max). */
export function range(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min)
}

/** Inclusive integer in [min, max]. */
export function intRange(rng: () => number, min: number, max: number): number {
  return Math.floor(min + rng() * (max - min + 1))
}
