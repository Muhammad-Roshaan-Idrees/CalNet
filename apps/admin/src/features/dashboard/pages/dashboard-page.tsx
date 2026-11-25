import { useQuery } from "@tanstack/react-query"
import { ArrowRightIcon } from "lucide-react"
import { Link } from "react-router"

import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { recentActivityQuery } from "@/features/activity/api/activity-queries"
import { ActivityFeed } from "@/features/activity/components/activity-feed"
import { GoalBreakdown } from "@/features/dashboard/components/goal-breakdown"
import { KpiStrip } from "@/features/dashboard/components/kpi-strip"
import { SignupsChart } from "@/features/dashboard/components/signups-chart"
import { foodStatsQuery } from "@/features/foods/api/foods-queries"
import { FOOD_CATEGORY_LABELS } from "@/features/foods/food-schema"
import { formatRelativeTime } from "@/lib/format"
import { CURRENT_ADMIN } from "@/mocks/mock-admins"

const RECENT_ACTIVITY_LIMIT = 6

function getGreeting(hour = new Date().getHours()) {
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

function RecentActivityCard() {
  const activityQuery = useQuery(recentActivityQuery(RECENT_ACTIVITY_LIMIT))

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
        <CardDescription>Latest changes by the admin team</CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/activity">
              Full log
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ActivityFeed entries={activityQuery.data} isLoading={activityQuery.isPending} timeFormat="relative" />
      </CardContent>
    </Card>
  )
}

function DraftsCard() {
  const { data: foodStats } = useQuery(foodStatsQuery())

  return (
    <Card>
      <CardHeader>
        <CardTitle>Drafts to review</CardTitle>
        <CardDescription>Hidden from the app until published</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <ul className="flex flex-col gap-3">
          {foodStats
            ? foodStats.recentDrafts.map((food) => (
                <li key={food.id} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">{food.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {FOOD_CATEGORY_LABELS[food.category]} · {formatRelativeTime(food.updatedAt)}
                  </span>
                </li>
              ))
            : Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-5 w-full" />)}
        </ul>
        {foodStats?.draftFoods === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing waiting. Every food is published.</p>
        ) : null}
        <Button variant="outline" className="mt-auto" asChild>
          <Link to="/foods?status=draft">Review drafts</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const firstName = CURRENT_ADMIN.fullName.split(" ")[0]

  return (
    <>
      <PageHeader
        title={`${getGreeting()}, ${firstName}`}
        description="Here's how CalNet is doing today."
      />
      <KpiStrip />
      <div className="grid gap-6 lg:grid-cols-3">
        <SignupsChart />
        <GoalBreakdown />
        <RecentActivityCard />
        <DraftsCard />
      </div>
    </>
  )
}
