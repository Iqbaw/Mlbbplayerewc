import { useEffect, type RefObject } from 'react'

type Options = {
  onSwipeLeft: () => void
  onSwipeRight: () => void
  /** Minimum horizontal travel, in px, before it counts. */
  threshold?: number
  enabled?: boolean
}

/**
 * Horizontal swipe detection for switching teams on touch devices.
 *
 * Deliberately conservative: the gesture only fires when it is clearly
 * horizontal (1.6× more X than Y) and clearly deliberate, so it never steals a
 * vertical scroll or turns a mistimed card tap into a page change. Listeners
 * are passive — we never call preventDefault, so native scrolling stays smooth.
 */
export function useSwipe(
  ref: RefObject<HTMLElement>,
  { onSwipeLeft, onSwipeRight, threshold = 64, enabled = true }: Options,
): void {
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return

    let startX = 0
    let startY = 0
    let startTime = 0
    let tracking = false

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        tracking = false
        return
      }
      const t = e.touches[0]
      startX = t.clientX
      startY = t.clientY
      startTime = e.timeStamp
      tracking = true
    }

    const onTouchEnd = (e: TouchEvent) => {
      if (!tracking) return
      tracking = false
      const t = e.changedTouches[0]
      if (!t) return

      const dx = t.clientX - startX
      const dy = t.clientY - startY
      const dt = e.timeStamp - startTime

      // A slow drag is probably a scroll correction, not a swipe.
      if (dt > 900) return
      if (Math.abs(dx) < threshold) return
      if (Math.abs(dx) < Math.abs(dy) * 1.6) return

      if (dx < 0) onSwipeLeft()
      else onSwipeRight()
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchend', onTouchEnd)
    }
  }, [ref, onSwipeLeft, onSwipeRight, threshold, enabled])
}
