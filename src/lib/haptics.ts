/**
 * Vibration is a progressive enhancement: unsupported on iOS Safari and on
 * desktop, and silently ignored when the user has reduced-motion on (a
 * reasonable proxy for "stop the theatrics").
 */
function canVibrate(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false
  if (typeof window !== 'undefined' && window.matchMedia) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  }
  return true
}

export function tapFeedback(): void {
  if (!canVibrate()) return
  try {
    navigator.vibrate(12)
  } catch {
    /* some browsers throw when the document is not focused */
  }
}

export function stickFeedback(): void {
  if (!canVibrate()) return
  try {
    navigator.vibrate([8, 26, 18])
  } catch {
    /* noop */
  }
}

export function celebrateFeedback(): void {
  if (!canVibrate()) return
  try {
    navigator.vibrate([14, 40, 14, 40, 42])
  } catch {
    /* noop */
  }
}
