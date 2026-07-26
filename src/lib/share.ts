/**
 * Sharing helpers. Everything degrades: Web Share → file download → clipboard →
 * a manual prompt, so the button always does *something* useful.
 */

export type ShareResult = 'shared' | 'downloaded' | 'copied' | 'failed'

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to the legacy path */
  }

  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

export async function shareLink(payload: {
  title: string
  text: string
  url: string
}): Promise<ShareResult> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share(payload)
      return 'shared'
    } catch (err) {
      // AbortError just means the user dismissed the sheet — not a failure we
      // should paper over with a clipboard copy they did not ask for.
      if (err instanceof DOMException && err.name === 'AbortError') return 'failed'
    }
  }
  return (await copyText(`${payload.text} ${payload.url}`)) ? 'copied' : 'failed'
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Give the browser a tick to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/**
 * Rasterises a DOM node and either shares it as a file or downloads it.
 * html2canvas is ~200 KB, so it is only pulled in when someone actually taps
 * share — it never touches the initial bundle.
 */
export async function shareOrDownloadNode(
  node: HTMLElement,
  filename: string,
  share: { title: string; text: string },
): Promise<ShareResult> {
  try {
    const { default: html2canvas } = await import('html2canvas')
    const canvas = await html2canvas(node, {
      backgroundColor: null,
      scale: Math.min(window.devicePixelRatio || 1, 3),
      logging: false,
      useCORS: true,
    })

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png', 0.96),
    )
    if (!blob) return 'failed'

    const file = new File([blob], filename, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] }) && navigator.share) {
      try {
        await navigator.share({ files: [file], title: share.title, text: share.text })
        return 'shared'
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return 'failed'
      }
    }

    downloadBlob(blob, filename)
    return 'downloaded'
  } catch {
    return 'failed'
  }
}
