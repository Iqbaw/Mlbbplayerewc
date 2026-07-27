/**
 * localStorage plumbing.
 *
 * Two keys, both versioned in the key name itself so a breaking change is a
 * rename rather than a risky in-place rewrite. Every read is defensive: a
 * corrupted or foreign value must never take the album down, it just resets to
 * empty. Every write is debounced, because revealing a card can fire several
 * state updates in one frame.
 */

import { TEAMS } from '@/data/teams'

export const ALBUM_KEY = 'mlbb_ewc26_album_v2'
export const COUNTS_KEY = 'mlbb_ewc26_counts_v1'

/** Older key names, newest-first. Read once on boot, then dropped. */
const LEGACY_ALBUM_KEYS: string[] = ['mlbb_ewc26_album_v1']
const LEGACY_COUNTS_KEYS: string[] = []

export type AlbumState = {
  revealed: Record<string, string[]>
  completedAt?: string
  /** First time the user opened the album — powers "completion time". */
  startedAt?: string
}

export type CountsState = {
  data: Record<string, number>
}

const EMPTY_ALBUM: AlbumState = { revealed: {} }

function hasStorage(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false
    const probe = '__mlbb_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return true
  } catch {
    // Safari private mode, disabled cookies, quota exhausted at zero bytes…
    return false
  }
}

const STORAGE_OK = hasStorage()

function readRaw(key: string): unknown {
  if (!STORAGE_OK) return null
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeRaw(key: string, value: unknown): void {
  if (!STORAGE_OK) return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Quota exceeded or serialisation failure — the album still works in-memory.
  }
}

/* ── Migration ──────────────────────────────────────────────────────────── */

/**
 * Normalises whatever came out of storage into the current shape. Handles
 * legacy keys, partially-written objects, and values that are the right type
 * but the wrong contents (e.g. non-numeric indices).
 */
function migrateAlbum(value: unknown): AlbumState {
  if (!value || typeof value !== 'object') return { ...EMPTY_ALBUM }
  const v = value as Partial<AlbumState> & Record<string, unknown>

  const revealed: Record<string, string[]> = {}
  const src = v.revealed
  if (src && typeof src === 'object' && !Array.isArray(src)) {
    for (const [slug, list] of Object.entries(src as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue
      const fallbackTeam = TEAMS.find((team) => team.slug === slug)
      const clean = Array.from(
        new Set(
          list
            .map((value) => {
              if (typeof value === 'string' && value.length > 0) return value
              if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
                return fallbackTeam?.players[value]?.id
              }
              return undefined
            })
            .filter((value): value is string => Boolean(value)),
        ),
      )
      if (clean.length) revealed[slug] = clean
    }
  }

  const out: AlbumState = { revealed }
  if (typeof v.completedAt === 'string') out.completedAt = v.completedAt
  if (typeof v.startedAt === 'string') out.startedAt = v.startedAt
  return out
}

function migrateCounts(value: unknown): CountsState {
  if (!value || typeof value !== 'object') return { data: {} }
  const v = value as Partial<CountsState>
  const data: Record<string, number> = {}
  if (v.data && typeof v.data === 'object' && !Array.isArray(v.data)) {
    for (const [k, n] of Object.entries(v.data as Record<string, unknown>)) {
      if (typeof n === 'number' && Number.isFinite(n) && n >= 0) data[k] = Math.floor(n)
    }
  }
  return { data }
}

function readWithLegacy<T>(key: string, legacy: string[], migrate: (v: unknown) => T): T {
  const current = readRaw(key)
  if (current !== null) return migrate(current)

  for (const old of legacy) {
    const value = readRaw(old)
    if (value !== null) {
      const migrated = migrate(value)
      writeRaw(key, migrated)
      try {
        window.localStorage.removeItem(old)
      } catch {
        /* best effort */
      }
      return migrated
    }
  }
  return migrate(null)
}

/* ── Public API ─────────────────────────────────────────────────────────── */

export function loadAlbum(): AlbumState {
  return readWithLegacy(ALBUM_KEY, LEGACY_ALBUM_KEYS, migrateAlbum)
}

export function loadCounts(): CountsState {
  return readWithLegacy(COUNTS_KEY, LEGACY_COUNTS_KEYS, migrateCounts)
}

/** Debounced writers — one timer per key, trailing edge. */
function makeDebouncedWriter<T>(key: string, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: T | undefined

  const flush = () => {
    if (timer) {
      clearTimeout(timer)
      timer = undefined
    }
    if (pending !== undefined) {
      writeRaw(key, pending)
      pending = undefined
    }
  }

  const schedule = (value: T) => {
    pending = value
    if (timer) clearTimeout(timer)
    timer = setTimeout(flush, wait)
  }

  if (typeof window !== 'undefined') {
    // Never lose the last reveal to a backgrounded tab or a hard close.
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush()
    })
  }

  return { schedule, flush }
}

const albumWriter = makeDebouncedWriter<AlbumState>(ALBUM_KEY, 320)
const countsWriter = makeDebouncedWriter<CountsState>(COUNTS_KEY, 320)

export const saveAlbum = albumWriter.schedule
export const saveCounts = countsWriter.schedule
export const flushStorage = () => {
  albumWriter.flush()
  countsWriter.flush()
}

export function clearAll(): void {
  if (!STORAGE_OK) return
  try {
    window.localStorage.removeItem(ALBUM_KEY)
    window.localStorage.removeItem(COUNTS_KEY)
  } catch {
    /* best effort */
  }
}

export const storageAvailable = STORAGE_OK
