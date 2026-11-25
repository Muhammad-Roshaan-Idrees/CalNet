import {
  getActivityCategory,
  type ActivityAction,
  type ActivityCategory,
  type ActivityEntry,
} from "@/features/activity/activity-schema"
import { createId, simulateLatency } from "@/lib/mock-latency"
import { includesText, paginate } from "@/lib/pagination"
import { CURRENT_ADMIN } from "@/mocks/mock-admins"
import { mockActivity } from "@/mocks/mock-activity"

// TODO(supabase): replace the in-memory array with the `admin_activity_log` table.
const activityTable = [...mockActivity]

export type ActivityListParams = {
  searchText: string
  category: ActivityCategory | "all"
  page: number
  pageSize?: number
}

export async function listActivity({ searchText, category, page, pageSize }: ActivityListParams) {
  await simulateLatency()

  const matchingEntries = activityTable.filter(
    (entry) =>
      (category === "all" || getActivityCategory(entry.action) === category) &&
      (includesText(entry.targetLabel, searchText) || includesText(entry.actorName, searchText))
  )

  return paginate(matchingEntries, page, pageSize)
}

export async function listRecentActivity(limit: number) {
  await simulateLatency()
  return activityTable.slice(0, limit)
}

/** Called by other feature APIs so every admin change lands in the audit trail. */
export function recordActivity(action: ActivityAction, targetLabel: string): ActivityEntry {
  const entry: ActivityEntry = {
    id: createId("act"),
    actorName: CURRENT_ADMIN.fullName,
    action,
    targetLabel,
    createdAt: new Date().toISOString(),
  }

  activityTable.unshift(entry)
  return entry
}
