import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { ABSOLUTE_ADMIN_EMAIL, supabase, supabaseConfigured } from '@/lib/supabase'

type AdminStore = {
  ready: boolean
  session: Session | null
  isAdmin: boolean
  error: string | null
  initialize: () => Promise<void>
  signInWithPassword: (email: string, password: string) => Promise<boolean>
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

  signInWithPassword: async (email, password) => {
    if (!supabase) {
      set({ error: 'Supabase belum terhubung. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.' })
      return false
    }
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !password) {
      set({ error: 'Email dan password wajib diisi.' })
      return false
    }
    set({ error: null })
    const { data, error } = await supabase.auth.signInWithPassword({ email: trimmed, password })
    if (error) {
      // Supabase returns "Invalid path specified in request URL" when the
      // project URL is malformed (e.g. trailing slash or extra path segments).
      const msg = /invalid.*path/i.test(error.message)
        ? 'URL Supabase salah format. Cek VITE_SUPABASE_URL di environment — harus berupa https://<project>.supabase.co (tanpa trailing slash atau path tambahan).'
        : error.message
      set({ error: msg })
      return false
    }
    // onAuthStateChange resolves the role, but resolve it here too so the UI
    // flips to the dashboard immediately without waiting for the event.
    const role = await resolveRole(data.session)
    set({ session: data.session, isAdmin: adminFrom(data.session, role), ready: true })
    if (!adminFrom(data.session, role)) {
      set({ error: 'Akun ini bukan admin mutlak.' })
    }
    return true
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
