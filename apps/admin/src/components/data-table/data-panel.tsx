import type { ReactNode } from "react"

import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

/** Card surface that holds a toolbar, a table and its pagination. */
export function DataPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Card size="sm" className={cn("gap-4 px-4", className)}>
      {children}
    </Card>
  )
}

export function DataToolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">{children}</div>
}
