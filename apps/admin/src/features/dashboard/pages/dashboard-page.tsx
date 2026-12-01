import { useQuery } from "@tanstack/react-query"
import { ArrowRightIcon } from "lucide-react"
import { Link } from "react-router"

import { QueryErrorRow } from "@/components/data-table/query-error"
import { PageHeader } from "@/components/layout/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { recentActivityQuery } from "@/features/activity/api/activity-queries"
import { ActivityFeed } from "@/features/activity/components/activity-feed"
import { useCurrentAdmin, usePermissions } from "@/features/auth/auth-context"
import { dashboardStatsQuery, type DashboardStats } from "@/features/dashboard/api/dashboard-api"
import { GoalBreakdown } from "@/features/dashboard/components/goal-breakdown"
import { ActivityLevelsCard, AudienceCard, FunnelCard, TeamCard } from "@/features/dashboard/components/insight-cards"
import { KpiStrip } from "@/features/dashboard/components/kpi-strip"
import { SignupsChart } from "@/features/dashboard/components/signups-chart"
import { formatDate, formatTime } from "@/lib/format"

const RECENT_ACTIVITY_LIMIT = 10

function getGreeting(hour = new Date().getHours()) {
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

function RecentActivityCard() {
  const activityQuery = useQuery(recentActivityQuery(RECENT_ACTIVITY_LIMIT))

  return (
    <Card className="lg:col-span-2 lg:row-span-2">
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
        {activityQuery.data?.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing yet. Changes made here will appear in this list.</p>
        ) : (
          <ActivityFeed entries={activityQuery.data} isLoading={activityQuery.isPending} timeFormat="relative" />
        )}
      </CardContent>
    </Card>
  )
}

function ReleaseCard({ stats }: { stats: DashboardStats | undefined }) {
  const { canEdit } = usePermissions()
  const release = stats?.latestRelease

  return (
    <Card>
      <CardHeader>
        <CardTitle>App on calnet.tech</CardTitle>
        <CardDescription>Newest release in the admin console</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        {!stats ? (
          <Skeleton className="h-16 w-full" />
        ) : release ? (
          <div className="flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="font-heading text-2xl font-bold tabular-nums">{release.version}</span>
              <StatusBadge tone={release.isPublished ? "success" : "neutral"}>
                {release.isPublished ? "Published" : "Draft"}
              </StatusBadge>
            </div>
            <p className="text-muted-foreground">
              Released {formatDate(release.releasedAt)} · {release.hasApk ? "APK attached" : "No APK yet"}
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No release added yet. The website shows the version written into its code until you publish one.
          </p>
        )}
        <Button variant="outline" className="mt-auto" asChild>
          <Link to="/releases">{canEdit ? "Manage releases" : "View releases"}</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const admin = useCurrentAdmin()
  const statsQuery = useQuery(dashboardStatsQuery())
  const firstName = admin.fullName.split(" ")[0]

  return (
    <>
      <PageHeader title={`${getGreeting()}, ${firstName}`} description={
          statsQuery.dataUpdatedAt
            ? `Here's how CalNet is doing. Updated ${formatTime(new Date(statsQuery.dataUpdatedAt).toISOString())}, refreshes every minute.`
            : "Here's how CalNet is doing."
        } />
      {statsQuery.isError ? <QueryErrorRow error={statsQuery.error} onRetry={() => statsQuery.refetch()} /> : null}
      <KpiStrip stats={statsQuery.data} />
      <div className="grid gap-6 lg:grid-cols-3">
        <SignupsChart stats={statsQuery.data} />
        <GoalBreakdown stats={statsQuery.data} />
        <FunnelCard stats={statsQuery.data} />
        <ActivityLevelsCard stats={statsQuery.data} />
        <AudienceCard stats={statsQuery.data} />
        <RecentActivityCard />
        <ReleaseCard stats={statsQuery.data} />
        <TeamCard stats={statsQuery.data} />
      </div>
    </>
  )
}
