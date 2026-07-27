import { create } from 'zustand'
import { clearAll, loadAlbum, saveAlbum, type AlbumState } from '@/lib/storage'
import { useContentStore } from './useContentStore'

type AlbumStore = {
  /** Stable player IDs, never array indexes: CMS reorder/delete cannot move progress. */
  revealed: Record<string, string[]>
  completedAt?: string
  startedAt?: string
  celebratePending: boolean
  reveal: (teamSlug: string, playerId: string) => void
  resetTeam: (teamSlug: string) => void
  resetEverything: () => void
  consumeCelebration: () => void
}

const initial: AlbumState = loadAlbum()

function persist(state: Pick<AlbumStore, 'revealed' | 'completedAt' | 'startedAt'>) {
  const payload: AlbumState = { revealed: state.revealed }
  if (state.completedAt) payload.completedAt = state.completedAt
  if (state.startedAt) payload.startedAt = state.startedAt
  saveAlbum(payload)
}

function countCurrent(revealed: Record<string, string[]>): number {
  let count = 0
  for (const team of useContentStore.getState().teams) {
    if (team.published === false) continue
    const valid = new Set(team.players.map((player) => player.id))
    count += (revealed[team.slug] ?? []).filter((id) => valid.has(id)).length
  }
  return count
}

function currentTarget(): number {
  return useContentStore.getState().teams
    .filter((team) => team.published !== false)
    .reduce((sum, team) => sum + team.players.length, 0)
}

export const useAlbumStore = create<AlbumStore>((set, get) => ({
  revealed: initial.revealed,
  completedAt: initial.completedAt,
  startedAt: initial.startedAt,
  celebratePending: false,

  reveal: (teamSlug, playerId) => {
    const state = get()
    const current = state.revealed[teamSlug] ?? []
    if (current.includes(playerId)) return
    const revealed = { ...state.revealed, [teamSlug]: [...current, playerId] }
    const startedAt = state.startedAt ?? new Date().toISOString()
    const target = currentTarget()
    const nowComplete = target > 0 && countCurrent(revealed) >= target
    const completedAt = nowComplete ? state.completedAt ?? new Date().toISOString() : state.completedAt
    set({ revealed, startedAt, completedAt, celebratePending: nowComplete && !state.completedAt })
    persist({ revealed, startedAt, completedAt })
  },

  resetTeam: (teamSlug) => {
    const state = get()
    if (!state.revealed[teamSlug]?.length) return
    const revealed = { ...state.revealed }
    delete revealed[teamSlug]
    set({ revealed, completedAt: undefined, celebratePending: false })
    persist({ revealed, completedAt: undefined, startedAt: state.startedAt })
  },

  resetEverything: () => {
    clearAll()
    set({ revealed: {}, completedAt: undefined, startedAt: undefined, celebratePending: false })
  },

  consumeCelebration: () => set({ celebratePending: false }),
}))

export function useIsRevealed(teamSlug: string, playerId: string): boolean {
  return useAlbumStore((state) => (state.revealed[teamSlug] ?? []).includes(playerId))
}

export function useTeamProgress(teamSlug: string): number {
  return useAlbumStore((state) => state.revealed[teamSlug]?.length ?? 0)
}

export function useTotalProgress(): number {
  const revealed = useAlbumStore((state) => state.revealed)
  const teams = useContentStore((state) => state.teams)
  let count = 0
  for (const team of teams) {
    if (team.published === false) continue
    const valid = new Set(team.players.map((player) => player.id))
    count += (revealed[team.slug] ?? []).filter((id) => valid.has(id)).length
  }
  return count
}

export function useIsComplete(): boolean {
  const total = useTotalProgress()
  const target = useContentStore((state) =>
    state.teams.filter((team) => team.published !== false).reduce((sum, team) => sum + team.players.length, 0),
  )
  return target > 0 && total >= target
}
