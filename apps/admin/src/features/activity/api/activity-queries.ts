import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import {
  listActivity,
  listRecentActivity,
  type ActivityListParams,
} from "@/features/activity/api/activity-api"

export const activityKeys = {
  all: ["activity"] as const,
  list: (params: ActivityListParams) => [...activityKeys.all, "list", params] as const,
  recent: (limit: number) => [...activityKeys.all, "recent", limit] as const,
}

export function activityListQuery(params: ActivityListParams) {
  return queryOptions({
    queryKey: activityKeys.list(params),
    queryFn: () => listActivity(params),
    placeholderData: keepPreviousData,
  })
}

export function recentActivityQuery(limit: number) {
  return queryOptions({
    queryKey: activityKeys.recent(limit),
    queryFn: () => listRecentActivity(limit),
  })
}
