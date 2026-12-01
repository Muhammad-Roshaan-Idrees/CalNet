import { queryOptions } from "@tanstack/react-query"

import { unwrap } from "@/lib/api-error"
import { supabase } from "@/lib/supabase"

export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "veryActive"

export type DashboardStats = {
  usersTotal: number
  usersVerified: number
  usersUnverified: number
  usersSetupCompleted: number
  usersSuspended: number
  usersToday: number | null
  signupsLast7Days: number
  signupsPrevious7Days: number
  signupsLast30Days: number | null
  signupsPrevious30Days: number | null
  activeLast7Days: number | null
  activeLast30Days: number | null
  dailySignups: { date: string; signups: number }[]
  goals: { lose: number; maintain: number; gain: number }
  activityLevels: Record<ActivityLevel, number> | null
  sexes: { female: number; male: number } | null
  avgCalorieTarget: number | null
  topCountries: { country: string; users: number }[] | null
  foodsTotal: number
  foodsPublished: number
  exercisesTotal: number
  exercisesPublished: number
  releasesTotal: number | null
  releasesPublished: number | null
  adminsActive: number
  adminsByRole: { super_admin: number; editor: number; viewer: number } | null
  adminEventsLast7Days: number | null
  latestRelease: { version: string; releasedAt: string; isPublished: boolean; hasApk: boolean } | null
  /** False until migration 0007 is run (the extra cards then show a hint). */
  hasExtendedStats: boolean
}

type StatsJson = {
  users_total: number
  users_verified: number
  users_unverified?: number
  users_setup_completed: number
  users_suspended: number
  users_today?: number
  signups_7d: number
  signups_prev_7d: number
  signups_30d?: number
  signups_prev_30d?: number
  active_7d?: number
  active_30d?: number
  daily_signups: { date: string; signups: number }[]
  goals: { lose: number; maintain: number; gain: number }
  activity_levels?: Record<ActivityLevel, number>
  sexes?: { female: number; male: number }
  avg_calorie_target?: number | null
  top_countries?: { country: string; users: number }[]
  foods_total: number
  foods_published: number
  exercises_total: number
  exercises_published: number
  releases_total?: number
  releases_published?: number
  admins_active: number
  admins_by_role?: { super_admin: number; editor: number; viewer: number }
  admin_events_7d?: number
  latest_release: { version: string; released_at: string; is_published: boolean; has_apk: boolean } | null
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const stats = unwrap(await supabase.rpc("admin_dashboard_stats")) as StatsJson
  return {
    usersTotal: stats.users_total,
    usersVerified: stats.users_verified,
    usersUnverified: stats.users_unverified ?? stats.users_total - stats.users_verified,
    usersSetupCompleted: stats.users_setup_completed,
    usersSuspended: stats.users_suspended,
    usersToday: stats.users_today ?? null,
    signupsLast7Days: stats.signups_7d,
    signupsPrevious7Days: stats.signups_prev_7d,
    signupsLast30Days: stats.signups_30d ?? null,
    signupsPrevious30Days: stats.signups_prev_30d ?? null,
    activeLast7Days: stats.active_7d ?? null,
    activeLast30Days: stats.active_30d ?? null,
    dailySignups: stats.daily_signups ?? [],
    goals: stats.goals ?? { lose: 0, maintain: 0, gain: 0 },
    activityLevels: stats.activity_levels ?? null,
    sexes: stats.sexes ?? null,
    avgCalorieTarget: stats.avg_calorie_target ?? null,
    topCountries: stats.top_countries ?? null,
    foodsTotal: stats.foods_total,
    foodsPublished: stats.foods_published,
    exercisesTotal: stats.exercises_total,
    exercisesPublished: stats.exercises_published,
    releasesTotal: stats.releases_total ?? null,
    releasesPublished: stats.releases_published ?? null,
    adminsActive: stats.admins_active,
    adminsByRole: stats.admins_by_role ?? null,
    adminEventsLast7Days: stats.admin_events_7d ?? null,
    latestRelease: stats.latest_release
      ? {
          version: stats.latest_release.version,
          releasedAt: stats.latest_release.released_at,
          isPublished: stats.latest_release.is_published,
          hasApk: stats.latest_release.has_apk,
        }
      : null,
    hasExtendedStats: stats.active_7d !== undefined,
  }
}

export function dashboardStatsQuery() {
  return queryOptions({ queryKey: ["dashboard", "stats"], queryFn: getDashboardStats, refetchInterval: 60_000 })
}
