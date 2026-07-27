import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { ABSOLUTE_ADMIN_EMAIL, supabase, supabaseConfigured } from '@/lib/supabase'

type AdminStore = {
  ready: boolean
  session: Session | null
  isAdmin: boolean
  error: string | null
  initialize: () => Promise<void>
  sendMagicLink: (email: string) => Promise<boolean>
  signOut: () => Promise<void>
}

let initialized = false

function adminFrom(session: Session | null, role?: string): boolean {
  return session?.user.email?.toLowerCase() === ABSOLUTE_ADMIN_EMAIL && role === 'admin'
}

async function resolveRole(session: Session | null): Promise<string | undefined> {
  if (!supabase || !session) return undefined
  const { data } = await supabase
    .from('profiles')
    .select('role')
    .eq('user_id', session.user.id)
    .maybeSingle()
  return data?.role
}

export const useAdminStore = create<AdminStore>((set) => ({
  ready: false,
  session: null,
  isAdmin: false,
  error: null,

  initialize: async () => {
    if (initialized) return
    initialized = true
    if (!supabase) {
      set({ ready: true, error: 'Database belum dikonfigurasi di environment deployment.' })
      return
    }

    const { data } = await supabase.auth.getSession()
    const role = await resolveRole(data.session)
    set({ ready: true, session: data.session, isAdmin: adminFrom(data.session, role) })

    supabase.auth.onAuthStateChange((_event, session) => {
      void resolveRole(session).then((nextRole) => {
        set({ session, isAdmin: adminFrom(session, nextRole), ready: true, error: null })
      })
    })
  },

  sendMagicLink: async (email) => {
    if (!supabase) {
      set({ error: 'Supabase belum terhubung. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.' })
      return false
    }
    if (email.trim().toLowerCase() !== ABSOLUTE_ADMIN_EMAIL) {
      set({ error: 'Email ini tidak punya akses admin.' })
      return false
    }
    const redirectTo = `${window.location.origin}/admin`
    const { error } = await supabase.auth.signInWithOtp({
      email: ABSOLUTE_ADMIN_EMAIL,
      options: { emailRedirectTo: redirectTo, shouldCreateUser: true },
    })
    set({ error: error?.message ?? null })
    return !error
  },

  signOut: async () => {
    if (supabase) await supabase.auth.signOut()
    set({ session: null, isAdmin: false })
  },
}))

export { supabaseConfigured }
