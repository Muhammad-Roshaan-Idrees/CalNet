import { EyeIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { usePermissions } from "@/features/auth/auth-context"
import { ADMIN_ROLE_DESCRIPTIONS, ADMIN_ROLE_LABELS } from "@/features/auth/auth-schema"

/** Always shows the access level, so a viewer knows why there are no edit buttons. */
export function RoleBadge() {
  const { role, canEdit } = usePermissions()

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant={canEdit ? "secondary" : "outline"} className="hidden cursor-default gap-1 sm:inline-flex">
          {canEdit ? null : <EyeIcon aria-hidden="true" />}
          {canEdit ? ADMIN_ROLE_LABELS[role] : "View only"}
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-60">{ADMIN_ROLE_DESCRIPTIONS[role]}</TooltipContent>
    </Tooltip>
  )
}
