import { queryOptions } from "@tanstack/react-query"

import { unwrap } from "@/lib/api-error"
import { supabase } from "@/lib/supabase"

export type DashboardStats = {
  usersTotal: number
  usersVerified: number
  usersSetupCompleted: number
  usersSuspended: number
  signupsLast7Days: number
  signupsPrevious7Days: number
  dailySignups: { date: string; signups: number }[]
  goals: { lose: number; maintain: number; gain: number }
  foodsTotal: number
  foodsPublished: number
  exercisesTotal: number
  exercisesPublished: number
  adminsActive: number
  latestRelease: { version: string; releasedAt: string; isPublished: boolean; hasApk: boolean } | null
}

type StatsJson = {
  users_total: number
  users_verified: number
  users_setup_completed: number
  users_suspended: number
  signups_7d: number
  signups_prev_7d: number
  daily_signups: { date: string; signups: number }[]
  goals: { lose: number; maintain: number; gain: number }
  foods_total: number
  foods_published: number
  exercises_total: number
  exercises_published: number
  admins_active: number
  latest_release: { version: string; released_at: string; is_published: boolean; has_apk: boolean } | null
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const stats = unwrap(await supabase.rpc("admin_dashboard_stats")) as StatsJson
  return {
    usersTotal: stats.users_total,
    usersVerified: stats.users_verified,
    usersSetupCompleted: stats.users_setup_completed,
    usersSuspended: stats.users_suspended,
    signupsLast7Days: stats.signups_7d,
    signupsPrevious7Days: stats.signups_prev_7d,
    dailySignups: stats.daily_signups ?? [],
    goals: stats.goals ?? { lose: 0, maintain: 0, gain: 0 },
    foodsTotal: stats.foods_total,
    foodsPublished: stats.foods_published,
    exercisesTotal: stats.exercises_total,
    exercisesPublished: stats.exercises_published,
    adminsActive: stats.admins_active,
    latestRelease: stats.latest_release
      ? {
          version: stats.latest_release.version,
          releasedAt: stats.latest_release.released_at,
          isPublished: stats.latest_release.is_published,
          hasApk: stats.latest_release.has_apk,
        }
      : null,
  }
}

export function dashboardStatsQuery() {
  return queryOptions({ queryKey: ["dashboard", "stats"], queryFn: getDashboardStats, refetchInterval: 60_000 })
}
