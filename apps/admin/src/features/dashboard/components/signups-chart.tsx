import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import type { DashboardStats } from "@/features/dashboard/api/dashboard-api"
import { Trend } from "@/features/dashboard/components/stat-card"

const CHART_CONFIG = {
  signups: { label: "Sign-ups", color: "var(--chart-1)" },
} satisfies ChartConfig

const AXIS_DATE_FORMATTER = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short" })

function formatAxisDate(isoDate: string) {
  return AXIS_DATE_FORMATTER.format(new Date(`${isoDate}T00:00:00`))
}

export function SignupsChart({ stats }: { stats: DashboardStats | undefined }) {
  const totalSignups = stats?.dailySignups.reduce((total, day) => total + day.signups, 0)

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Sign-ups</CardTitle>
        <CardDescription>
          {totalSignups === undefined ? "Last 30 days" : `${totalSignups} new accounts in the last 30 days`}
          {stats?.signupsLast30Days != null && stats.signupsPrevious30Days != null ? (
            <>
              {" · "}
              <Trend current={stats.signupsLast30Days} previous={stats.signupsPrevious30Days} period="the 30 days before" />
            </>
          ) : null}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {stats ? (
          <ChartContainer config={CHART_CONFIG} className="aspect-auto h-64 w-full">
            <BarChart data={stats.dailySignups} margin={{ left: -20, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={28} tickFormatter={formatAxisDate} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
              <ChartTooltip
                cursor={{ fill: "var(--muted)" }}
                content={<ChartTooltipContent labelFormatter={(_, payload) => formatAxisDate(payload[0]?.payload.date)} />}
              />
              <Bar dataKey="signups" fill="var(--color-signups)" radius={[4, 4, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ChartContainer>
        ) : (
          <Skeleton className="h-64 w-full rounded-2xl" />
        )}
      </CardContent>
    </Card>
  )
}
