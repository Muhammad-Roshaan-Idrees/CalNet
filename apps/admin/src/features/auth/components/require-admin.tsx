import type { ReactNode } from "react"
import { Navigate, useLocation } from "react-router"

import { AppLoadingScreen } from "@/components/layout/app-loading-screen"
import { useAuth } from "@/features/auth/auth-context"

/** Only a signed-in, active admin gets past this; everyone else goes to the sign-in page. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { state } = useAuth()
  const location = useLocation()

  if (state.status === "loading") return <AppLoadingScreen />
  if (state.status === "signedOut") {
    const next = `${location.pathname}${location.search}`
    const search = next === "/" ? "" : `?next=${encodeURIComponent(next)}`
    return <Navigate to={`/sign-in${search}`} replace />
  }
  return children
}
