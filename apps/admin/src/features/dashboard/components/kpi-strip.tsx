import { TrendingDownIcon, TrendingUpIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { DashboardStats } from "@/features/dashboard/api/dashboard-api"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

function Kpi({ label, value, detail }: { label: string; value: number | undefined; detail: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 bg-card px-5 py-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-heading text-2xl font-bold tabular-nums">
        {value === undefined ? <Skeleton className="my-1 h-6 w-16" /> : formatNumber(value)}
      </dd>
      <dd className="text-xs text-muted-foreground">{detail}</dd>
    </div>
  )
}

function WeekOverWeek({ current, previous }: { current: number; previous: number }) {
  const difference = current - previous
  const isUp = difference >= 0
  const TrendIcon = isUp ? TrendingUpIcon : TrendingDownIcon

  return (
    <span className="inline-flex items-center gap-1">
      <TrendIcon className={cn("size-3.5", isUp ? "text-success" : "text-destructive")} aria-hidden="true" />
      <span className="tabular-nums">
        {isUp ? "+" : "−"}
        {Math.abs(difference)}
      </span>{" "}
      vs the week before
    </span>
  )
}

function share(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100)
}

export function KpiStrip({ stats }: { stats: DashboardStats | undefined }) {
  return (
    <Card size="sm" className="py-0">
      <dl className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="Total users"
          value={stats?.usersTotal}
          detail={stats ? `${formatNumber(stats.usersVerified)} verified · ${stats.usersSuspended} suspended` : "Loading"}
        />
        <Kpi
          label="New this week"
          value={stats?.signupsLast7Days}
          detail={stats ? <WeekOverWeek current={stats.signupsLast7Days} previous={stats.signupsPrevious7Days} /> : "Loading"}
        />
        <Kpi
          label="Finished setup"
          value={stats?.usersSetupCompleted}
          detail={stats ? `${share(stats.usersSetupCompleted, stats.usersTotal)}% of all accounts have a plan` : "Loading"}
        />
        <Kpi
          label="Catalogue"
          value={stats ? stats.foodsPublished + stats.exercisesPublished : undefined}
          detail={stats ? `${stats.foodsPublished} foods · ${stats.exercisesPublished} exercises live` : "Loading"}
        />
      </dl>
    </Card>
  )
}
