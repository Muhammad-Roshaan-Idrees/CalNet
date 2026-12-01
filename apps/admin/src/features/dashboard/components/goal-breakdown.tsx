import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import type { DashboardStats } from "@/features/dashboard/api/dashboard-api"
import { USER_GOAL_LABELS, USER_GOALS } from "@/features/users/user-schema"

export function GoalBreakdown({ stats }: { stats: DashboardStats | undefined }) {
  const goalTotal = stats ? stats.goals.lose + stats.goals.maintain + stats.goals.gain : 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>What people are aiming for</CardTitle>
        <CardDescription>Goal chosen during profile setup</CardDescription>
      </CardHeader>
      <CardContent>
        {stats && goalTotal === 0 ? (
          <p className="text-sm text-muted-foreground">No one has finished profile setup yet.</p>
        ) : (
          <ul className="flex flex-col gap-5">
            {USER_GOALS.map((goal) => {
              const count = stats?.goals[goal] ?? 0
              const percent = goalTotal ? Math.round((count / goalTotal) * 100) : 0
              return (
                <li key={goal} className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between text-sm">
                    <span>{USER_GOAL_LABELS[goal]}</span>
                    {stats ? (
                      <span className="text-muted-foreground tabular-nums">
                        {count} · {percent}%
                      </span>
                    ) : (
                      <Skeleton className="h-4 w-12" />
                    )}
                  </div>
                  <Progress value={percent} aria-label={`${USER_GOAL_LABELS[goal]}: ${percent}%`} />
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
