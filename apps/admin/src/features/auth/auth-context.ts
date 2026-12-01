import { createContext, useContext } from "react"

import type { AdminProfile, AdminRole } from "@/features/auth/auth-schema"

export type AuthState =
  | { status: "loading" }
  | { status: "signedOut"; notice?: string }
  | { status: "ready"; admin: AdminProfile }

export type AuthContextValue = {
  state: AuthState
  /** Called by the sign-in page once the admin record is confirmed. */
  completeSignIn: (admin: AdminProfile) => void
  signOut: (notice?: string) => Promise<void>
  /** Re-reads the admin's role from the database (signs out if access was removed). */
  refreshAdmin: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>")
  return value
}

/** The signed-in admin. Only use inside the guarded app shell. */
export function useCurrentAdmin(): AdminProfile {
  const { state } = useAuth()
  if (state.status !== "ready") throw new Error("useCurrentAdmin needs a signed-in admin")
  return state.admin
}

export type Permissions = {
  role: AdminRole
  /** Add, edit, publish and delete content; suspend users; releases and settings. */
  canEdit: boolean
  /** Add, change and remove admins. */
  canManageTeam: boolean
}

export function usePermissions(): Permissions {
  const { role } = useCurrentAdmin()
  return {
    role,
    canEdit: role === "editor" || role === "super_admin",
    canManageTeam: role === "super_admin",
  }
}
