import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Normalize the Supabase project URL:
 * - Trim whitespace
 * - Remove trailing slashes (avoids "//auth/v1/token" double-slash 404)
 * - Remove any accidental path segments appended to the base
 *
 * The correct value is always `https://<project-ref>.supabase.co`
 */
function normalizeUrl(raw: string | undefined): string {
  if (!raw) return ''
  let u = raw.trim().replace(/\/+$/, '')
  // If someone accidentally pasted the full REST URL, strip paths like /rest/v1 or /auth/v1
  try {
    const parsed = new URL(u)
    u = `${parsed.protocol}//${parsed.host}`
  } catch {
    // not a valid URL — return as-is and let createClient fail gracefully
  }
  return u
}

const url = normalizeUrl(import.meta.env.VITE_SUPABASE_URL)
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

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
