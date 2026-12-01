import { useIsFetching, useQueryClient } from "@tanstack/react-query"
import { RefreshCwIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useAuth } from "@/features/auth/auth-context"
import { cn } from "@/lib/utils"

/** Reloads every list and number on screen, and re-checks the signed-in admin's access. */
export function RefreshButton() {
  const queryClient = useQueryClient()
  const { refreshAdmin } = useAuth()
  const fetchingCount = useIsFetching()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const isBusy = isRefreshing || fetchingCount > 0

  async function refresh() {
    setIsRefreshing(true)
    try {
      await Promise.all([refreshAdmin(), queryClient.invalidateQueries({ refetchType: "active" })])
      const failed = queryClient.getQueryCache().findAll({ type: "active" }).some((query) => query.state.status === "error")
      if (failed) toast.error("Some data couldn't be loaded. Check your connection and try again.")
      else toast.success("Up to date.", { duration: 1500 })
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Refresh data" onClick={() => void refresh()} disabled={isRefreshing}>
          <RefreshCwIcon className={cn(isBusy && "animate-spin")} />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Refresh data</TooltipContent>
    </Tooltip>
  )
}
