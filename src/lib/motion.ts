import { useReducedMotion } from 'framer-motion'
import type { Transition } from 'framer-motion'

/** House spring. Matches the brief: stiffness ~260, damping ~22. */
export const SPRING: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 22,
  mass: 0.9,
}

export const SPRING_SOFT: Transition = {
  type: 'spring',
  stiffness: 180,
  damping: 26,
}

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 30,
}

/**
 * True when the user has asked the OS to reduce motion. Everything decorative —
 * parallax, confetti, the infinite stamp spin, the card flip — checks this and
 * degrades to an instant state change rather than disappearing entirely.
 */
export function usePrefersReducedMotion(): boolean {
  return useReducedMotion() ?? false
}

/** Stagger helper for entrance animations. */
export function staggerContainer(stagger = 0.045, delay = 0.05) {
  return {
    hidden: {},
    show: {
      transition: { staggerChildren: stagger, delayChildren: delay },
    },
  }
}

export const riseIn = {
  hidden: { opacity: 0, y: 28, scale: 0.94 },
  show: { opacity: 1, y: 0, scale: 1, transition: SPRING },
}
