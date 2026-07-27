import { create } from 'zustand'
import { supabase } from '@/lib/supabase'

type VoteResult = { accepted: boolean; total: number; error?: string }

type VoteStore = {
  totals: Record<string, number>
  loaded: Record<string, boolean>
  busy: Record<string, boolean>
  load: (ids: string[]) => Promise<void>
  vote: (playerId: string) => Promise<VoteResult>
}

const IDENTITY_KEY = 'mlbb_fire_identity'

/**
 * A stable 64-hex browser identity. The serverless API derives a stronger
 * server-side hash, but when only the public Supabase keys are configured we
 * fall back to calling the RPC directly and this value dedupes repeat taps from
 * the same browser (one accepted vote per player per day).
 */
function clientIdentity(): string {
  if (typeof window === 'undefined') return '0'.repeat(64)
  try {
    const existing = window.localStorage.getItem(IDENTITY_KEY)
    if (existing && /^[a-f0-9]{64}$/.test(existing)) return existing
    const bytes = new Uint8Array(32)
    crypto.getRandomValues(bytes)
    const value = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    window.localStorage.setItem(IDENTITY_KEY, value)
    return value
  } catch {
    return '0'.repeat(64)
  }
}

async function loadFromSupabase(ids: string[]): Promise<Record<string, number> | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('fire_votes').select('player_id,total').in('player_id', ids)
  if (error) return null
  const totals = Object.fromEntries(ids.map((id) => [id, 0])) as Record<string, number>
  for (const row of data ?? []) totals[row.player_id as string] = Number(row.total)
  return totals
}

async function voteViaSupabase(playerId: string): Promise<VoteResult | null> {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('cast_fire_vote', {
    p_player_id: playerId,
    p_voter_hash: clientIdentity(),
  })
  if (error) return { accepted: false, total: 0, error: error.message }
  const row = Array.isArray(data) ? data[0] : data
  return { accepted: Boolean(row?.accepted), total: Number(row?.total ?? 0) }
}

export const useVoteStore = create<VoteStore>((set, get) => ({
  totals: {},
  loaded: {},
  busy: {},

  load: async (ids) => {
    const missing = Array.from(new Set(ids.filter((id) => !get().loaded[id])))
    if (!missing.length) return

    const commit = (totals: Record<string, number>) => {
      const zeroed = Object.fromEntries(missing.map((id) => [id, 0]))
      set((state) => ({
        totals: { ...state.totals, ...zeroed, ...totals },
        loaded: { ...state.loaded, ...Object.fromEntries(missing.map((id) => [id, true])) },
      }))
    }

    try {
      const response = await fetch(`/api/vote?ids=${encodeURIComponent(missing.join(','))}`)
      if (!response.ok) throw new Error('offline')
      const body = (await response.json()) as { totals?: Record<string, number> }
      commit(body.totals ?? {})
      return
    } catch {
      // The serverless endpoint is missing or misconfigured. Read the public
      // totals straight from Supabase instead so the counters still populate.
    }

    const fallback = await loadFromSupabase(missing)
    if (fallback) commit(fallback)
    // Otherwise leave the ids unloaded so a later mount can retry.
  },

  vote: async (playerId) => {
    if (get().busy[playerId]) return { accepted: false, total: get().totals[playerId] ?? 0 }
    const before = get().totals[playerId] ?? 0
    set((state) => ({
      totals: { ...state.totals, [playerId]: before + 1 },
      busy: { ...state.busy, [playerId]: true },
    }))

    const settle = (result: VoteResult) => {
      set((state) => ({
        totals: { ...state.totals, [playerId]: result.error ? before : result.total },
        busy: { ...state.busy, [playerId]: false },
      }))
      return result
    }

    // 1. Preferred path: the secure serverless API (server-side identity hash).
    try {
      const response = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId }),
      })
      const body = (await response.json().catch(() => ({}))) as {
        accepted?: boolean
        total?: number
        error?: string
      }
      if (response.ok) {
        return settle({ accepted: Boolean(body.accepted), total: Number(body.total ?? before + 1) })
      }
      // A 503 means the vote API env vars are absent — fall through to Supabase.
      if (response.status !== 503) {
        throw new Error(body.error || 'Vote gagal disimpan.')
      }
    } catch {
      // Network failure or the API is not deployed — try the direct path below.
    }

    // 2. Fallback: call the Supabase RPC directly with the public anon key.
    const viaSupabase = await voteViaSupabase(playerId)
    if (viaSupabase && !viaSupabase.error) return settle(viaSupabase)

    return settle({
      accepted: false,
      total: before,
      error: viaSupabase?.error ?? 'Vote gagal disimpan. Coba lagi sebentar.',
    })
  },
}))

export function useFireTotal(playerId: string): number {
  return useVoteStore((state) => state.totals[playerId] ?? 0)
}
