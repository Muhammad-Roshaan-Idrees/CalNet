import { ShieldCheckIcon, UserIcon, UtensilsIcon, type LucideIcon } from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import {
  ACTIVITY_ACTION_LABELS,
  getActivityCategory,
  type ActivityCategory,
  type ActivityEntry,
} from "@/features/activity/activity-schema"
import { formatRelativeTime, formatTime } from "@/lib/format"

const CATEGORY_ICONS: Record<ActivityCategory, LucideIcon> = {
  user: UserIcon,
  food: UtensilsIcon,
  admin: ShieldCheckIcon,
}

type ActivityFeedProps = {
  entries: ActivityEntry[] | undefined
  isLoading: boolean
  timeFormat: "relative" | "clock"
  skeletonCount?: number
}

export function ActivityFeed({ entries, isLoading, timeFormat, skeletonCount = 5 }: ActivityFeedProps) {
  if (isLoading) {
    return (
      <ul className="flex flex-col gap-4" aria-hidden="true">
        {Array.from({ length: skeletonCount }, (_, index) => (
          <li key={index} className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-4 flex-1" />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <ul className="flex flex-col gap-1">
      {entries?.map((entry) => {
        const CategoryIcon = CATEGORY_ICONS[getActivityCategory(entry.action)]
        return (
          <li key={entry.id} className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-muted/60">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <CategoryIcon className="size-3.5" aria-hidden="true" />
            </span>
            <p className="flex-1 text-sm leading-6">
              <span className="font-medium">{entry.actorName}</span>{" "}
              <span className="text-muted-foreground">{ACTIVITY_ACTION_LABELS[entry.action]}</span>{" "}
              {entry.action === "admin.signed_in" ? null : <span className="font-medium">{entry.targetLabel}</span>}
            </p>
            <time
              dateTime={entry.createdAt}
              className="shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums"
            >
              {timeFormat === "relative" ? formatRelativeTime(entry.createdAt) : formatTime(entry.createdAt)}
            </time>
          </li>
        )
      })}
    </ul>
  )
}
