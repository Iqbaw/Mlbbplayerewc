import { create } from 'zustand'

type VoteResult = { accepted: boolean; total: number; error?: string }

type VoteStore = {
  totals: Record<string, number>
  loaded: Record<string, boolean>
  busy: Record<string, boolean>
  load: (ids: string[]) => Promise<void>
  vote: (playerId: string) => Promise<VoteResult>
}

export const useVoteStore = create<VoteStore>((set, get) => ({
  totals: {},
  loaded: {},
  busy: {},

  load: async (ids) => {
    const missing = Array.from(new Set(ids.filter((id) => !get().loaded[id])))
    if (!missing.length) return
    try {
      const response = await fetch(`/api/vote?ids=${encodeURIComponent(missing.join(','))}`)
      if (!response.ok) throw new Error('offline')
      const body = (await response.json()) as { totals?: Record<string, number> }
      const zeroed = Object.fromEntries(missing.map((id) => [id, 0]))
      set((state) => ({
        totals: { ...state.totals, ...zeroed, ...(body.totals ?? {}) },
        loaded: { ...state.loaded, ...Object.fromEntries(missing.map((id) => [id, true])) },
      }))
    } catch {
      // A transient failure remains retryable on the next mount. Vote totals are
      // never replaced by unrelated sticker-collection seed counts.
    }
  },

  vote: async (playerId) => {
    if (get().busy[playerId]) return { accepted: false, total: get().totals[playerId] ?? 0 }
    const before = get().totals[playerId] ?? 0
    set((state) => ({
      totals: { ...state.totals, [playerId]: before + 1 },
      busy: { ...state.busy, [playerId]: true },
    }))

    try {
      const response = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId }),
      })
      const body = (await response.json()) as { accepted?: boolean; total?: number; error?: string }
      if (!response.ok) throw new Error(body.error || 'Vote gagal disimpan.')
      const total = Number(body.total ?? before)
      set((state) => ({
        totals: { ...state.totals, [playerId]: total },
        busy: { ...state.busy, [playerId]: false },
      }))
      return { accepted: Boolean(body.accepted), total }
    } catch (error) {
      set((state) => ({
        totals: { ...state.totals, [playerId]: before },
        busy: { ...state.busy, [playerId]: false },
      }))
      return { accepted: false, total: before, error: error instanceof Error ? error.message : 'Vote gagal disimpan.' }
    }
  },
}))

export function useFireTotal(playerId: string): number {
  return useVoteStore((state) => state.totals[playerId] ?? 0)
}
