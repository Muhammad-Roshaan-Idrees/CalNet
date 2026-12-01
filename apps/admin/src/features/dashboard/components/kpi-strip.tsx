import {
  ActivityIcon,
  BookOpenCheckIcon,
  FlameIcon,
  MailWarningIcon,
  UserCheckIcon,
  UserPlusIcon,
  UsersIcon,
  UserXIcon,
} from "lucide-react"

import type { DashboardStats } from "@/features/dashboard/api/dashboard-api"
import { StatCard, Trend } from "@/features/dashboard/components/stat-card"
import { percent } from "@/lib/percent"
import { formatNumber } from "@/lib/format"

/** Eight headline numbers; each card opens the list behind it. */
export function KpiStrip({ stats }: { stats: DashboardStats | undefined }) {
  const loading = stats === undefined

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Total users"
        icon={UsersIcon}
        value={stats?.usersTotal}
        to="/users"
        detail={
          stats
            ? `${formatNumber(stats.usersVerified)} verified${stats.usersToday ? ` · ${stats.usersToday} joined today` : ""}`
            : null
        }
      />
      <StatCard
        label="New this week"
        icon={UserPlusIcon}
        value={stats?.signupsLast7Days}
        to="/users"
        detail={stats ? <Trend current={stats.signupsLast7Days} previous={stats.signupsPrevious7Days} period="the week before" /> : null}
      />
      <StatCard
        label="Active this week"
        icon={ActivityIcon}
        value={loading ? undefined : stats.activeLast7Days}
        detail={
          stats?.activeLast7Days !== null && stats
            ? `${percent(stats.activeLast7Days ?? 0, stats.usersTotal)}% signed in · ${formatNumber(stats.activeLast30Days ?? 0)} in 30 days`
            : "Run migration 0007 to see this"
        }
      />
      <StatCard
        label="Finished setup"
        icon={UserCheckIcon}
        value={stats?.usersSetupCompleted}
        detail={stats ? `${percent(stats.usersSetupCompleted, stats.usersTotal)}% of accounts have a plan` : null}
      />
      <StatCard
        label="Average daily target"
        icon={FlameIcon}
        unit="kcal"
        value={loading ? undefined : stats.avgCalorieTarget}
        detail={stats?.hasExtendedStats ? "Across people who finished setup" : "Run migration 0007 to see this"}
      />
      <StatCard
        label="Waiting to verify"
        icon={MailWarningIcon}
        tone={stats && stats.usersUnverified > 0 ? "warning" : "default"}
        value={stats?.usersUnverified}
        to="/users?status=unverified"
        detail="Signed up, email not verified yet"
      />
      <StatCard
        label="Suspended"
        icon={UserXIcon}
        tone={stats && stats.usersSuspended > 0 ? "danger" : "default"}
        value={stats?.usersSuspended}
        to="/users?status=suspended"
        detail="Can't sign in until restored"
      />
      <StatCard
        label="Live catalogue"
        icon={BookOpenCheckIcon}
        value={stats ? stats.foodsPublished + stats.exercisesPublished : undefined}
        to="/foods"
        detail={
          stats
            ? `${stats.foodsPublished} foods · ${stats.exercisesPublished} exercises · ${
                stats.foodsTotal - stats.foodsPublished + (stats.exercisesTotal - stats.exercisesPublished)
              } drafts`
            : null
        }
      />
    </div>
  )
}
