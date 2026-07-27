import { create } from 'zustand'
import {
  PhotoError,
  clearPhotos,
  deletePhoto,
  formatBytes,
  getAllPhotos,
  normaliseImage,
  photoStorageAvailable,
  putPhoto,
} from '@/lib/photos'

/**
 * Uploaded player photos, exposed to the UI as plain object URLs.
 *
 * The blobs themselves live in IndexedDB (see `@/lib/photos`); this store only
 * owns the `blob:` URLs that React renders and is therefore the single place
 * responsible for revoking them. Every action is async and never throws — it
 * returns a result object so the caller can show a message inline.
 */

export type UploadResult = { ok: true; trimmed: boolean } | { ok: false; error: string }

type PhotoStore = {
  /** False until IndexedDB has been read once. */
  hydrated: boolean
  /** False when the browser gives us no persistent store (photos are session-only). */
  supported: boolean
  /** playerId → object URL */
  photos: Record<string, string>
  /** Total size of the stored blobs. */
  bytes: number

  hydrate: () => Promise<void>
  upload: (playerId: string, file: File) => Promise<UploadResult>
  remove: (playerId: string) => Promise<void>
  clear: () => Promise<void>
}

/** Live object URLs and the blob sizes behind them, kept outside React state. */
const urls = new Map<string, string>()
const sizes = new Map<string, number>()

function trackUrl(playerId: string, blob: Blob): string {
  const previous = urls.get(playerId)
  const url = URL.createObjectURL(blob)
  urls.set(playerId, url)
  sizes.set(playerId, blob.size)
  // Revoke on the next tick so a swap never blanks the <img> mid-paint.
  if (previous) window.setTimeout(() => URL.revokeObjectURL(previous), 1000)
  return url
}

function releaseUrl(playerId: string): void {
  const url = urls.get(playerId)
  if (url) URL.revokeObjectURL(url)
  urls.delete(playerId)
  sizes.delete(playerId)
}

function totalBytes(): number {
  let sum = 0
  for (const size of sizes.values()) sum += size
  return sum
}

let hydrating: Promise<void> | null = null

export const usePhotoStore = create<PhotoStore>((set, get) => ({
  hydrated: false,
  supported: true,
  photos: {},
  bytes: 0,

  hydrate: () => {
    if (get().hydrated) return Promise.resolve()
    // Both App boot and a direct visit to /foto call this; only read once.
    if (hydrating) return hydrating

    hydrating = (async () => {
      const supported = await photoStorageAvailable()
      const rows = await getAllPhotos()

      const photos: Record<string, string> = {}
      for (const row of rows) photos[row.id] = trackUrl(row.id, row.blob)

      set({ hydrated: true, supported, photos, bytes: totalBytes() })
    })()

    return hydrating
  },

  upload: async (playerId, file) => {
    try {
      const { blob, width, height, trimmed } = await normaliseImage(file)

      // Write to disk first: if the quota is blown we must not show a photo
      // that vanishes on the next reload.
      const stored = await putPhoto({
        id: playerId,
        blob,
        width,
        height,
        addedAt: new Date().toISOString(),
      })

      const url = trackUrl(playerId, blob)
      set((state) => ({
        photos: { ...state.photos, [playerId]: url },
        bytes: totalBytes(),
        supported: state.supported && stored,
      }))

      if (!stored) {
        return {
          ok: false,
          error: `Foto tampil sekarang tapi gagal disimpan (kuota penuh?). Total terpakai ${formatBytes(totalBytes())}.`,
        }
      }
      return { ok: true, trimmed }
    } catch (error) {
      const message =
        error instanceof PhotoError
          ? error.message
          : 'Gagal memproses gambar — coba file lain.'
      return { ok: false, error: message }
    }
  },

  remove: async (playerId) => {
    await deletePhoto(playerId)
    releaseUrl(playerId)
    set((state) => {
      const photos = { ...state.photos }
      delete photos[playerId]
      return { photos, bytes: totalBytes() }
    })
  },

  clear: async () => {
    await clearPhotos()
    for (const id of Array.from(urls.keys())) releaseUrl(id)
    set({ photos: {}, bytes: 0 })
  },
}))

/* ── Selectors ──────────────────────────────────────────────────────────── */

/** The uploaded photo for one player, or undefined. */
export function usePlayerPhoto(playerId: string): string | undefined {
  return usePhotoStore((s) => s.photos[playerId])
}

export function usePhotoCount(): number {
  return usePhotoStore((s) => Object.keys(s.photos).length)
}
