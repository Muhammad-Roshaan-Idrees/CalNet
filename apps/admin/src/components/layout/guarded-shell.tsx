import { AppShell } from "@/components/layout/app-shell"
import { RequireAdmin } from "@/features/auth/components/require-admin"

/** The signed-in console. Everything inside needs an active admin. */
export function GuardedShell() {
  return (
    <RequireAdmin>
      <AppShell />
    </RequireAdmin>
  )
}
