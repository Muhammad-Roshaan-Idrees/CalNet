import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** False when the .env values are missing; the sign-in page explains what to set. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY)

/**
 * The admin console uses the same public (anon / publishable) key as the app. What an admin
 * may do is decided by the database (row level security and role-checking functions in
 * supabase/migrations/0005_admin_panel.sql), never by this website.
 */
export const supabase = createClient(
  SUPABASE_URL || "https://not-configured.supabase.co",
  SUPABASE_KEY || "not-configured",
  {
    auth: {
      storageKey: "calnet-admin-auth",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  }
)

/** Public URL of a file in a public storage bucket. */
export function publicFileUrl(bucket: string, path: string) {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}
