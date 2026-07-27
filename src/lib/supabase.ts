import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

/**
 * Null is intentional: the checked-in project remains previewable without
 * secrets, while production becomes database-backed as soon as the two Vite
 * variables are present. Every mutation is still protected by Supabase RLS.
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null

export const supabaseConfigured = Boolean(supabase)
export const ABSOLUTE_ADMIN_EMAIL = 'iqbal.albatmi@gmail.com'

export function safeAssetName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}
