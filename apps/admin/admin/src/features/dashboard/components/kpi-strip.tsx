import { useQuery } from "@tanstack/react-query"
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { foodStatsQuery } from "@/features/foods/api/foods-queries"
import { userStatsQuery } from "@/features/users/api/users-queries"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

type KpiProps = {
  label: string
  value: number | undefined
  detail: ReactNode
}

function Kpi({ label, value, detail }: KpiProps) {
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

export function KpiStrip() {
  const userStats = useQuery(userStatsQuery()).data
  const foodStats = useQuery(foodStatsQuery()).data

  return (
    <Card size="sm" className="py-0">
      <dl className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="Total users"
          value={userStats?.totalUsers}
          detail={userStats ? `${formatNumber(userStats.activeUsers)} active · ${userStats.expertCount} experts` : "Loading"}
        />
        <Kpi
          label="New this week"
          value={userStats?.signupsLast7Days}
          detail={
            userStats ? (
              <WeekOverWeek current={userStats.signupsLast7Days} previous={userStats.signupsPrevious7Days} />
            ) : (
              "Loading"
            )
          }
        />
        <Kpi
          label="Foods in catalogue"
          value={foodStats?.totalFoods}
          detail={foodStats ? `${foodStats.draftFoods} drafts waiting for review` : "Loading"}
        />
        <Kpi label="Meals logged" value={userStats?.mealsLogged} detail="All time, across every user" />
      </dl>
    </Card>
  )
}
