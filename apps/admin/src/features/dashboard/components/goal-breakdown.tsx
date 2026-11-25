import { useQuery } from "@tanstack/react-query"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { userStatsQuery } from "@/features/users/api/users-queries"
import { NUTRITION_GOAL_LABELS, NUTRITION_GOALS } from "@/features/users/user-schema"

export function GoalBreakdown() {
  const { data: userStats } = useQuery(userStatsQuery())

  return (
    <Card>
      <CardHeader>
        <CardTitle>What people are aiming for</CardTitle>
        <CardDescription>Goal picked during onboarding</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-5">
          {NUTRITION_GOALS.map((goal) => {
            const count = userStats?.goalBreakdown[goal]
            const share = userStats && count !== undefined ? Math.round((count / userStats.totalUsers) * 100) : 0

            return (
              <li key={goal} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between text-sm">
                  <span>{NUTRITION_GOAL_LABELS[goal]}</span>
                  {userStats ? (
                    <span className="text-muted-foreground tabular-nums">
                      {count} · {share}%
                    </span>
                  ) : (
                    <Skeleton className="h-4 w-12" />
                  )}
                </div>
                <Progress value={share} aria-label={`${NUTRITION_GOAL_LABELS[goal]}: ${share}%`} />
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
