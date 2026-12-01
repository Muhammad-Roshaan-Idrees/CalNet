import {
  DownloadIcon,
  DumbbellIcon,
  PackageIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  UserIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import {
  describeAction,
  describeDetails,
  type ActivityCategory,
  type ActivityEntry,
} from "@/features/activity/activity-schema"
import { formatRelativeTime, formatTime } from "@/lib/format"

const CATEGORY_ICONS: Record<ActivityCategory, LucideIcon> = {
  user: UserIcon,
  food: UtensilsIcon,
  exercise: DumbbellIcon,
  release: PackageIcon,
  settings: SlidersHorizontalIcon,
  admin: ShieldCheckIcon,
  export: DownloadIcon,
}

type ActivityFeedProps = {
  entries: ActivityEntry[] | undefined
  isLoading: boolean
  timeFormat: "relative" | "clock"
  skeletonCount?: number
  showDetails?: boolean
}

export function ActivityFeed({ entries, isLoading, timeFormat, skeletonCount = 5, showDetails = false }: ActivityFeedProps) {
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
        const CategoryIcon = CATEGORY_ICONS[entry.category]
        const detail = showDetails ? describeDetails(entry) : null
        const target =
          entry.action === "admin.signed_in"
            ? null
            : entry.action === "settings.updated"
              ? "site settings"
              : entry.targetLabel

        return (
          <li key={entry.id} className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-muted/60">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <CategoryIcon className="size-3.5" aria-hidden="true" />
            </span>
            <div className="flex-1 text-sm leading-6">
              <p>
                <span className="font-medium">{entry.actorName}</span>{" "}
                <span className="text-muted-foreground">{describeAction(entry.action)}</span>{" "}
                {target ? <span className="font-medium">{target}</span> : null}
              </p>
              {detail ? <p className="text-xs text-muted-foreground">{detail}</p> : null}
            </div>
            <time dateTime={entry.createdAt} className="shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums">
              {timeFormat === "relative" ? formatRelativeTime(entry.createdAt) : formatTime(entry.createdAt)}
            </time>
          </li>
        )
      })}
    </ul>
  )
}
