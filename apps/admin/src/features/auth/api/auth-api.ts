import { ADMIN_ROLES, type AdminProfile, type AdminRole, type SignInInput } from "@/features/auth/auth-schema"
import { toApiError } from "@/lib/api-error"
import { isSupabaseConfigured, supabase } from "@/lib/supabase"

type AdminProfileRow = { user_id: string; email: string; full_name: string; role: string } | null

const NOT_AN_ADMIN = "This account doesn't have access to the admin console."

function toAdminProfile(row: AdminProfileRow): AdminProfile | null {
  if (!row || !ADMIN_ROLES.includes(row.role as AdminRole)) return null
  return { userId: row.user_id, email: row.email, fullName: row.full_name || row.email, role: row.role as AdminRole }
}

/** The signed-in person's admin record, or null if they are not an active admin. */
export async function fetchAdminProfile(recordSignIn = false): Promise<AdminProfile | null> {
  const { data, error } = await supabase.rpc("my_admin_profile", { p_record_sign_in: recordSignIn })
  if (error) throw toApiError(error)
  return toAdminProfile(data as AdminProfileRow)
}

function toSignInError(error: { message?: string; code?: string; status?: number }) {
  const code = error.code ?? ""
  const message = (error.message ?? "").toLowerCase()
  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return new Error("Incorrect email or password.")
  }
  if (code === "email_not_confirmed") return new Error("Verify this email in the CalNet app first.")
  if (code === "user_banned" || message.includes("banned")) return new Error("This account is suspended.")
  if (code.startsWith("over_") || message.includes("rate limit")) {
    return new Error("Too many attempts. Wait a minute and try again.")
  }
  if ((error.status ?? 0) >= 500) return new Error("The server had a problem. Try again shortly.")
  return toApiError(error)
}

export async function signIn({ email, password }: SignInInput): Promise<AdminProfile> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase isn't configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.")
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw toSignInError(error)

  let profile: AdminProfile | null
  try {
    profile = await fetchAdminProfile(true)
  } catch (profileError) {
    await supabase.auth.signOut({ scope: "local" })
    throw profileError
  }
  if (!profile) {
    // A real CalNet account, but not on the admin team (or disabled): leave nothing behind.
    await supabase.auth.signOut({ scope: "local" })
    throw new Error(NOT_AN_ADMIN)
  }
  return profile
}

export async function signOut() {
  await supabase.auth.signOut({ scope: "local" })
}
