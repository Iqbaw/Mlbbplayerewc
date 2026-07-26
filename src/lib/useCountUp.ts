import { useEffect, useRef, useState } from 'react'

/**
 * Animates a number towards `target`. Used for the "collected by N fans" pill
 * and the album header counter. Jumps straight to the value when the user
 * prefers reduced motion.
 *
 * The baseline is tracked in a ref that only advances as frames are painted —
 * never optimistically at the top of the effect. That matters because effects
 * can run more than once for the same target (StrictMode in development, or any
 * change to `duration`/`enabled`); advancing the baseline eagerly would make
 * the second run see "already there" and leave the counter frozen at its old
 * value.
 */
export function useCountUp(target: number, opts?: { duration?: number; enabled?: boolean }) {
  const duration = opts?.duration ?? 700
  const enabled = opts?.enabled ?? true
  const [value, setValue] = useState(target)
  const current = useRef(target)
  const frame = useRef(0)

  useEffect(() => {
    if (current.current === target) return

    if (!enabled || duration <= 0) {
      current.current = target
      setValue(target)
      return
    }

    const from = current.current
    const delta = target - from
    const start = performance.now()

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      // easeOutCubic — fast, then settles, which reads as a mechanical counter.
      const eased = 1 - Math.pow(1 - t, 3)
      const next = Math.round(from + delta * eased)
      current.current = next
      setValue(next)
      if (t < 1) frame.current = requestAnimationFrame(step)
    }

    frame.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame.current)
  }, [target, duration, enabled])

  return value
}

/** 1759 → "1.759" (Indonesian thousands separator). */
export function formatCount(n: number): string {
  return n.toLocaleString('id-ID')
}
