import { Spinner } from "@/components/ui/spinner"

/** Shown while the first lazy-loaded route chunk downloads. */
export function AppLoadingScreen() {
  return (
    <div className="flex min-h-svh items-center justify-center text-muted-foreground" role="status">
      <Spinner className="size-5" />
      <span className="sr-only">Loading CalNet Admin</span>
    </div>
  )
}
