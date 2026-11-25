import { z } from "zod"

export const ACTIVITY_ACTIONS = [
  "user.updated",
  "user.suspended",
  "user.reactivated",
  "food.created",
  "food.updated",
  "food.published",
  "food.deleted",
  "admin.invited",
  "admin.role_changed",
  "admin.signed_in",
] as const

export const ACTIVITY_CATEGORIES = ["user", "food", "admin"] as const

export const activityEntrySchema = z.object({
  id: z.string(),
  actorName: z.string(),
  action: z.enum(ACTIVITY_ACTIONS),
  targetLabel: z.string(),
  createdAt: z.iso.datetime(),
})

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number]
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number]
export type ActivityEntry = z.infer<typeof activityEntrySchema>

export const ACTIVITY_ACTION_LABELS: Record<ActivityAction, string> = {
  "user.updated": "updated user",
  "user.suspended": "suspended user",
  "user.reactivated": "reactivated user",
  "food.created": "added food",
  "food.updated": "edited food",
  "food.published": "published food",
  "food.deleted": "deleted food",
  "admin.invited": "invited admin",
  "admin.role_changed": "changed access for",
  "admin.signed_in": "signed in",
}

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  user: "Users",
  food: "Food catalogue",
  admin: "Admin team",
}

export function getActivityCategory(action: ActivityAction): ActivityCategory {
  return action.split(".")[0] as ActivityCategory
}
