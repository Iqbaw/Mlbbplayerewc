import { create } from 'zustand'
import {
  clearAll,
  loadAlbum,
  loadCounts,
  saveAlbum,
  saveCounts,
  type AlbumState,
} from '@/lib/storage'
import { CARDS_PER_TEAM } from '@/data/types'
import { TEAMS, TOTAL_CARDS, seedCountFor } from '@/data/teams'

type AlbumStore = {
  revealed: Record<string, number[]>
  /** Local +1s layered on top of the seeded collect counts. */
  countBumps: Record<string, number>
  completedAt?: string
  startedAt?: string
  /**
   * Set for exactly one transition when the final card lands, so the album page
   * can route to /complete without re-firing on every later render.
   */
  celebratePending: boolean

  reveal: (teamSlug: string, index: number) => void
  resetTeam: (teamSlug: string) => void
  resetEverything: () => void
  consumeCelebration: () => void
}

const initialAlbum: AlbumState = loadAlbum()
const initialCounts = loadCounts()

function persist(state: Pick<AlbumStore, 'revealed' | 'completedAt' | 'startedAt'>) {
  const payload: AlbumState = { revealed: state.revealed }
  if (state.completedAt) payload.completedAt = state.completedAt
  if (state.startedAt) payload.startedAt = state.startedAt
  saveAlbum(payload)
}

function countTotal(revealed: Record<string, number[]>): number {
  let n = 0
  for (const team of TEAMS) n += revealed[team.slug]?.length ?? 0
  return n
}

export const useAlbumStore = create<AlbumStore>((set, get) => ({
  revealed: initialAlbum.revealed,
  countBumps: initialCounts.data,
  completedAt: initialAlbum.completedAt,
  startedAt: initialAlbum.startedAt,
  celebratePending: false,

  reveal: (teamSlug, index) => {
    const state = get()
    const current = state.revealed[teamSlug] ?? []
    if (current.includes(index)) return

    const revealed = {
      ...state.revealed,
      [teamSlug]: [...current, index].sort((a, b) => a - b),
    }

    const key = `${teamSlug}_${index}`
    const countBumps = { ...state.countBumps, [key]: (state.countBumps[key] ?? 0) + 1 }

    // Stamp the clock on the very first sticker so /complete can show a duration.
    const startedAt = state.startedAt ?? new Date().toISOString()

    const total = countTotal(revealed)
    const nowComplete = total >= TOTAL_CARDS
    const completedAt = nowComplete ? (state.completedAt ?? new Date().toISOString()) : state.completedAt

    set({
      revealed,
      countBumps,
      startedAt,
      completedAt,
      celebratePending: nowComplete && !state.completedAt,
    })

    persist({ revealed, completedAt, startedAt })
    saveCounts({ data: countBumps })
  },

  resetTeam: (teamSlug) => {
    const state = get()
    if (!state.revealed[teamSlug]?.length) return

    const revealed = { ...state.revealed }
    delete revealed[teamSlug]

    // Roll back this team's local +1s too, so the counter stays honest.
    const countBumps = { ...state.countBumps }
    for (let i = 0; i < CARDS_PER_TEAM; i += 1) delete countBumps[`${teamSlug}_${i}`]

    // The album is no longer complete; drop the completion stamp.
    set({ revealed, countBumps, completedAt: undefined, celebratePending: false })
    persist({ revealed, completedAt: undefined, startedAt: state.startedAt })
    saveCounts({ data: countBumps })
  },

  resetEverything: () => {
    clearAll()
    set({
      revealed: {},
      countBumps: {},
      completedAt: undefined,
      startedAt: undefined,
      celebratePending: false,
    })
  },

  consumeCelebration: () => set({ celebratePending: false }),
}))

/* ── Selectors ──────────────────────────────────────────────────────────── */

export function useIsRevealed(teamSlug: string, index: number): boolean {
  return useAlbumStore((s) => (s.revealed[teamSlug] ?? []).includes(index))
}

export function useTeamProgress(teamSlug: string): number {
  return useAlbumStore((s) => s.revealed[teamSlug]?.length ?? 0)
}

export function useTotalProgress(): number {
  return useAlbumStore((s) => countTotal(s.revealed))
}

export function useCollectCount(teamSlug: string, index: number): number {
  return useAlbumStore(
    (s) => seedCountFor(teamSlug, index) + (s.countBumps[`${teamSlug}_${index}`] ?? 0),
  )
}

export function useIsComplete(): boolean {
  return useAlbumStore((s) => countTotal(s.revealed) >= TOTAL_CARDS)
}
