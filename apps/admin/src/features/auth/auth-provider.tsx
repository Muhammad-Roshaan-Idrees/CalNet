import { useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"

import { fetchAdminProfile, signOut as signOutRequest } from "@/features/auth/api/auth-api"
import { AuthContext, type AuthContextValue, type AuthState } from "@/features/auth/auth-context"
import type { AdminProfile } from "@/features/auth/auth-schema"
import { isSupabaseConfigured, supabase } from "@/lib/supabase"

const ACCESS_REMOVED = "Your admin access was removed or disabled."
const RECHECK_AFTER_MS = 60_000

/**
 * Holds the signed-in admin. The role is read from the database at start-up and again
 * whenever the tab comes back into view, so a removed or demoted admin loses access
 * without having to sign out. (The database enforces every rule regardless.)
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>(isSupabaseConfigured ? { status: "loading" } : { status: "signedOut" })
  const lastCheckRef = useRef(0)

  const signOut = useCallback(
    async (notice?: string) => {
      await signOutRequest()
      queryClient.clear()
      setState({ status: "signedOut", notice })
    },
    [queryClient]
  )

  const refreshAdmin = useCallback(async () => {
    lastCheckRef.current = Date.now()
    const { data } = await supabase.auth.getSession()
    if (!data.session) {
      setState({ status: "signedOut" })
      return
    }
    try {
      const admin = await fetchAdminProfile()
      if (admin) {
        setState((current) =>
          current.status === "ready" &&
          current.admin.role === admin.role &&
          current.admin.fullName === admin.fullName
            ? current
            : { status: "ready", admin }
        )
      } else {
        await signOut(ACCESS_REMOVED)
      }
    } catch {
      // Offline or a server hiccup: keep the current state; the next check will retry.
      setState((current) => (current.status === "loading" ? { status: "signedOut", notice: "Couldn't reach the server. Try again." } : current))
    }
  }, [signOut])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    void Promise.resolve().then(refreshAdmin)

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        queryClient.clear()
        setState((current) => (current.status === "signedOut" ? current : { status: "signedOut" }))
      }
    })

    function handleVisible() {
      if (document.visibilityState === "visible" && Date.now() - lastCheckRef.current > RECHECK_AFTER_MS) {
        void refreshAdmin()
      }
    }
    document.addEventListener("visibilitychange", handleVisible)

    return () => {
      listener.subscription.unsubscribe()
      document.removeEventListener("visibilitychange", handleVisible)
    }
  }, [queryClient, refreshAdmin])

  const completeSignIn = useCallback((admin: AdminProfile) => {
    lastCheckRef.current = Date.now()
    setState({ status: "ready", admin })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ state, completeSignIn, signOut, refreshAdmin }),
    [state, completeSignIn, signOut, refreshAdmin]
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
