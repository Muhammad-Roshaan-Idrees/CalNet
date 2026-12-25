import { cn } from "@/lib/utils"

/** CalNet app icon (white background + full-color mark). */
export function CalnetLogo({ className }: { className?: string }) {
  return (
    <img
      src="/calnet-mark.png"
      alt=""
      aria-hidden="true"
      className={cn("size-8 shrink-0 rounded-full object-cover", className)}
    />
  )
}