/**
 * Player photo storage.
 *
 * Uploaded cut-outs are real images — a single 1600px PNG can be 1–2 MB, so
 * localStorage (5 MB total, string-only) is not an option. Everything lives in
 * IndexedDB as `Blob`s instead, keyed by `player.id`.
 *
 * Two rules shape this module:
 *
 *  1. Transparency is sacred. These are die-cut PNGs meant to sit in front of
 *     the poster type, so every re-encode path keeps the alpha channel (WebP
 *     when the browser can write it, PNG otherwise — never JPEG).
 *  2. Storage must never take the album down. If IndexedDB is missing or
 *     blocked (Safari private mode, hardened browsers), the API degrades to a
 *     no-op and the app keeps the photos in memory for the session.
 */

const DB_NAME = 'mlbb_ewc26_photos'
const DB_VERSION = 1
const STORE = 'photos'

/** Longest edge after normalisation. Enough for a full-bleed landing hero. */
export const MAX_DIMENSION = 1600

/** Anything larger is rejected before we even try to decode it. */
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024

export type StoredPhoto = {
  id: string
  blob: Blob
  width: number
  height: number
  addedAt: string
}

/* ── IndexedDB plumbing ─────────────────────────────────────────────────── */

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(null)
      return
    }
    let request: IDBOpenDBRequest
    try {
      request = window.indexedDB.open(DB_NAME, DB_VERSION)
    } catch {
      resolve(null)
      return
    }

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
    // Firefox in private mode resolves neither callback; don't hang the boot.
    request.onblocked = () => resolve(null)
  })

  return dbPromise
}

function tx<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) {
          resolve(null)
          return
        }
        try {
          const transaction = db.transaction(STORE, mode)
          const request = run(transaction.objectStore(STORE))
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => resolve(null)
          transaction.onabort = () => resolve(null)
        } catch {
          resolve(null)
        }
      }),
  )
}

export async function photoStorageAvailable(): Promise<boolean> {
  return (await openDb()) !== null
}

export async function getAllPhotos(): Promise<StoredPhoto[]> {
  const rows = await tx<StoredPhoto[]>('readonly', (store) => store.getAll() as IDBRequest<StoredPhoto[]>)
  if (!rows) return []
  // Defensive: a foreign or half-written row must not break hydration.
  return rows.filter((row) => row && typeof row.id === 'string' && row.blob instanceof Blob)
}

export async function putPhoto(photo: StoredPhoto): Promise<boolean> {
  const result = await tx('readwrite', (store) => store.put(photo))
  return result !== null
}

export async function deletePhoto(id: string): Promise<void> {
  await tx('readwrite', (store) => store.delete(id))
}

export async function clearPhotos(): Promise<void> {
  await tx('readwrite', (store) => store.clear())
}

/** Rough on-disk footprint of the uploaded photos, in bytes. */
export async function photoBytes(): Promise<number> {
  const rows = await getAllPhotos()
  return rows.reduce((sum, row) => sum + row.blob.size, 0)
}

/* ── Image normalisation ────────────────────────────────────────────────── */

let webpSupport: boolean | null = null

function canWriteWebp(): boolean {
  if (webpSupport !== null) return webpSupport
  try {
    const probe = document.createElement('canvas')
    probe.width = 1
    probe.height = 1
    webpSupport = probe.toDataURL('image/webp').startsWith('data:image/webp')
  } catch {
    webpSupport = false
  }
  return webpSupport
}

export class PhotoError extends Error {}

const ACCEPTED = /^image\/(png|webp|avif|jpeg|jpg|gif)$/i

async function decode(file: Blob): Promise<{
  source: CanvasImageSource
  width: number
  height: number
  release: () => void
}> {
  // createImageBitmap is the fast path and avoids a layout-attached <img>.
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      }
    } catch {
      /* fall through to the <img> path */
    }
  }

  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new PhotoError('Gambar tidak bisa dibaca.'))
      el.src = url
    })
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    }
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new PhotoError('Gagal mengekspor gambar.'))),
      type,
      quality,
    )
  })
}

/**
 * Finds the bounding box of the non-transparent pixels.
 *
 * Exported cut-outs almost always carry a band of empty pixels around the
 * figure, and that padding is exactly what stops the hero from sitting flush
 * on the bottom edge of the poster. Cropping it here means the layout can just
 * anchor the image and trust it.
 *
 * Returns `null` when the image is opaque (nothing to trim) or fully empty.
 */
function alphaBounds(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): { x: number; y: number; w: number; h: number } | null {
  let data: Uint8ClampedArray
  try {
    data = ctx.getImageData(0, 0, width, height).data
  } catch {
    return null // tainted canvas — should not happen for local files
  }

  let top = height
  let left = width
  let right = -1
  let bottom = -1

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * width * 4
    for (let x = 0; x < width; x += 1) {
      // 8/255 ignores the near-invisible fringe some exporters leave behind.
      if (data[rowStart + x * 4 + 3] > 8) {
        if (y < top) top = y
        if (y > bottom) bottom = y
        if (x < left) left = x
        if (x > right) right = x
      }
    }
  }

  if (right < 0 || bottom < 0) return null
  const w = right - left + 1
  const h = bottom - top + 1
  // Less than a 1% saving is not worth a re-encode.
  if (w >= width * 0.99 && h >= height * 0.99) return null
  return { x: left, y: top, w, h }
}

function hasMeaningfulTransparency(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): boolean {
  try {
    const data = ctx.getImageData(0, 0, width, height).data
    let transparent = 0
    const pixels = width * height
    // Sampling every fourth pixel keeps large 4K uploads cheap while still
    // reliably distinguishing a cut-out from an opaque rectangle.
    for (let pixel = 0; pixel < pixels; pixel += 4) {
      if (data[pixel * 4 + 3] < 245) transparent += 1
    }
    return transparent > pixels * 0.0025
  } catch {
    return false
  }
}

export type NormaliseResult = {
  blob: Blob
  width: number
  height: number
  /** True when transparent padding was cropped away. */
  trimmed: boolean
  /** True when the source contains a meaningful transparent area. */
  hasTransparency: boolean
}

/**
 * Turns whatever the user picked into a bounded, alpha-preserving image:
 * decode → trim transparent padding → downscale to {@link MAX_DIMENSION} →
 * re-encode as WebP (or PNG where WebP cannot be written).
 */
export async function normaliseImage(file: File): Promise<NormaliseResult> {
  if (!ACCEPTED.test(file.type)) {
    throw new PhotoError('Format tidak didukung — pakai PNG (disarankan), WebP, atau JPG.')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new PhotoError(
      `File terlalu besar (${formatBytes(file.size)}). Maksimum ${formatBytes(MAX_UPLOAD_BYTES)}.`,
    )
  }

  const { source, width, height, release } = await decode(file)
  if (!width || !height) {
    release()
    throw new PhotoError('Gambar kosong atau rusak.')
  }

  try {
    // Pass 1 — draw at native size so the alpha channel can be measured.
    const probe = document.createElement('canvas')
    probe.width = width
    probe.height = height
    const probeCtx = probe.getContext('2d', { willReadFrequently: true })
    if (!probeCtx) throw new PhotoError('Canvas tidak tersedia di browser ini.')
    probeCtx.drawImage(source, 0, 0)

    const hasTransparency = hasMeaningfulTransparency(probeCtx, width, height)
    const box = alphaBounds(probeCtx, width, height) ?? { x: 0, y: 0, w: width, h: height }
    const trimmed = box.w !== width || box.h !== height

    // Pass 2 — crop + downscale in one draw.
    const scale = Math.min(1, MAX_DIMENSION / Math.max(box.w, box.h))
    const outW = Math.max(1, Math.round(box.w * scale))
    const outH = Math.max(1, Math.round(box.h * scale))

    const noWorkNeeded = !trimmed && scale === 1 && (file.type === 'image/png' || file.type === 'image/webp')
    if (noWorkNeeded && file.size <= 1_200_000) {
      // Already small, already lossless, already tight — keep the original bytes.
      return { blob: file, width: outW, height: outH, trimmed: false, hasTransparency }
    }

    const out = document.createElement('canvas')
    out.width = outW
    out.height = outH
    const ctx = out.getContext('2d')
    if (!ctx) throw new PhotoError('Canvas tidak tersedia di browser ini.')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, box.x, box.y, box.w, box.h, 0, 0, outW, outH)

    const blob = canWriteWebp()
      ? await toBlob(out, 'image/webp', 0.92)
      : await toBlob(out, 'image/png')

    return { blob, width: outW, height: outH, trimmed, hasTransparency }
  } finally {
    release()
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
