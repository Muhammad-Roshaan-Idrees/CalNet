import type { ReactNode } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import type { ActivityLevel, DashboardStats } from "@/features/dashboard/api/dashboard-api"
import { percent } from "@/lib/percent"
import { formatNumber } from "@/lib/format"

type Row = { label: string; value: number }

/** Labelled bars, each as a share of `total`. */
function BarList({ rows, total }: { rows: Row[]; total: number }) {
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((row) => {
        const share = percent(row.value, total)
        return (
          <li key={row.label} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{row.label}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {formatNumber(row.value)} · {share}%
              </span>
            </div>
            <Progress value={share} aria-label={`${row.label}: ${share}%`} />
          </li>
        )
      })}
    </ul>
  )
}

function InsightCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">{children}</CardContent>
    </Card>
  )
}

const LOADING = (
  <div className="flex flex-col gap-4">
    {Array.from({ length: 4 }, (_, index) => (
      <Skeleton key={index} className="h-8 w-full" />
    ))}
  </div>
)

const NEEDS_0007 = (
  <p className="text-sm text-muted-foreground">
    Run <code className="rounded bg-muted px-1 py-0.5 text-xs">supabase/migrations/0007_admin_dashboard_stats.sql</code> to see this.
  </p>
)

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Sedentary",
  light: "Lightly active",
  moderate: "Moderately active",
  active: "Active",
  veryActive: "Very active",
}

/** Signed up → verified → plan → active this week. Shows where people drop off. */
export function FunnelCard({ stats }: { stats: DashboardStats | undefined }) {
  return (
    <InsightCard title="Account funnel" description="Where new people get to">
      {!stats ? (
        LOADING
      ) : (
        <BarList
          total={stats.usersTotal}
          rows={[
            { label: "Signed up", value: stats.usersTotal },
            { label: "Verified email", value: stats.usersVerified },
            { label: "Finished setup", value: stats.usersSetupCompleted },
            ...(stats.activeLast7Days === null ? [] : [{ label: "Active this week", value: stats.activeLast7Days }]),
          ]}
        />
      )}
    </InsightCard>
  )
}

export function ActivityLevelsCard({ stats }: { stats: DashboardStats | undefined }) {
  const levels = stats?.activityLevels
  const total = levels ? Object.values(levels).reduce((sum, count) => sum + count, 0) : 0

  return (
    <InsightCard title="How active people are" description="Activity level chosen during setup">
      {!stats ? (
        LOADING
      ) : !levels ? (
        NEEDS_0007
      ) : total === 0 ? (
        <p className="text-sm text-muted-foreground">No one has finished profile setup yet.</p>
      ) : (
        <BarList
          total={total}
          rows={(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => ({ label: ACTIVITY_LABELS[level], value: levels[level] }))}
        />
      )}
    </InsightCard>
  )
}

export function AudienceCard({ stats }: { stats: DashboardStats | undefined }) {
  const countries = stats?.topCountries
  const sexes = stats?.sexes
  const sexTotal = sexes ? sexes.female + sexes.male : 0
  const countryTotal = countries ? countries.reduce((sum, row) => sum + row.users, 0) : 0

  return (
    <InsightCard title="Who uses CalNet" description="Top countries and sex, from profiles">
      {!stats ? (
        LOADING
      ) : !countries || !sexes ? (
        NEEDS_0007
      ) : countryTotal === 0 && sexTotal === 0 ? (
        <p className="text-sm text-muted-foreground">Not enough profile data yet.</p>
      ) : (
        <div className="flex flex-col gap-5">
          {countryTotal > 0 ? (
            <BarList total={countryTotal} rows={countries.map((row) => ({ label: row.country, value: row.users }))} />
          ) : null}
          {sexTotal > 0 ? (
            <div className="grid grid-cols-2 gap-3 border-t pt-4 text-sm">
              <div>
                <p className="text-muted-foreground">Female</p>
                <p className="font-heading text-lg font-bold tabular-nums">{percent(sexes.female, sexTotal)}%</p>
              </div>
              <div>
                <p className="text-muted-foreground">Male</p>
                <p className="font-heading text-lg font-bold tabular-nums">{percent(sexes.male, sexTotal)}%</p>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </InsightCard>
  )
}

export function TeamCard({ stats }: { stats: DashboardStats | undefined }) {
  const roles = stats?.adminsByRole

  return (
    <InsightCard title="Admin team" description="Active admins and changes this week">
      {!stats ? (
        LOADING
      ) : (
        <div className="flex h-full flex-col gap-4">
          <dl className="flex flex-col divide-y rounded-lg border text-sm">
            {(
              [
                ["Super admins", roles?.super_admin],
                ["Editors", roles?.editor],
                ["Viewers", roles?.viewer],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex items-center justify-between px-3 py-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-heading font-bold tabular-nums">{value ?? "—"}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">
            {stats.adminEventsLast7Days === null
              ? `${stats.adminsActive} active admins.`
              : `${formatNumber(stats.adminEventsLast7Days)} changes logged in the last 7 days by ${stats.adminsActive} active admins.`}
          </p>
          <Button variant="outline" className="mt-auto" asChild>
            <Link to="/activity">Open the activity log</Link>
          </Button>
        </div>
      )}
    </InsightCard>
  )
}
