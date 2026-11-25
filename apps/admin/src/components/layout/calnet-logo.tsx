import { cn } from "@/lib/utils"

/** CalNet leaf mark. Inherits its colour from `currentColor`. */
export function CalnetLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("size-4", className)}>
      <path
        d="M5 19c0-8 5.5-13.5 14-14-.4 8.6-6 14-14 14Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <path d="M5 19 13 11" stroke="var(--sidebar-primary)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
