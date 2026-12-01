/** What an entry is about. Matches admin_activity_log.entity_type. */
export const ACTIVITY_CATEGORIES = ["user", "food", "exercise", "release", "settings", "admin", "export"] as const
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number]

export type ActivityEntry = {
  id: number
  actorName: string
  actorEmail: string | null
  action: string
  category: ActivityCategory
  targetLabel: string | null
  details: Record<string, unknown>
  createdAt: string
}

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  user: "Users",
  food: "Foods",
  exercise: "Exercises",
  release: "Releases",
  settings: "Site settings",
  admin: "Admin team",
  export: "Exports",
}

/** Verb phrase shown between the admin's name and the item. */
const ACTION_LABELS: Record<string, string> = {
  "admin.signed_in": "signed in",
  "admin.added": "added to the admin team:",
  "admin.role_changed": "changed access for",
  "admin.disabled": "disabled admin access for",
  "admin.enabled": "re-enabled admin access for",
  "admin.removed": "removed from the admin team:",
  "user.suspended": "suspended",
  "user.restored": "restored access for",
  "food.created": "added food",
  "food.updated": "edited food",
  "food.published": "published food",
  "food.unpublished": "unpublished food",
  "food.deleted": "deleted food",
  "exercise.created": "added exercise",
  "exercise.updated": "edited exercise",
  "exercise.published": "published exercise",
  "exercise.unpublished": "unpublished exercise",
  "exercise.deleted": "deleted exercise",
  "release.created": "added release",
  "release.updated": "edited release",
  "release.published": "published release",
  "release.unpublished": "unpublished release",
  "release.deleted": "deleted release",
  "settings.updated": "updated the",
  "data.exported": "exported",
}

export function describeAction(action: string) {
  return ACTION_LABELS[action] ?? action.replace(/[._]/g, " ")
}

/** Extra detail worth showing under an entry (role change, suspension reason, rows exported). */
export function describeDetails(entry: ActivityEntry): string | null {
  const { details } = entry
  if (entry.action === "admin.role_changed" && details.from && details.to) {
    return `${roleName(details.from)} → ${roleName(details.to)}`
  }
  if (entry.action === "admin.added" && details.role) return `as ${roleName(details.role)}`
  if (entry.action === "user.suspended" && typeof details.reason === "string") return `Reason: ${details.reason}`
  if (entry.action === "data.exported" && typeof details.rows === "number") return `${details.rows} rows as CSV`
  if (Array.isArray(details.fields) && details.fields.length) {
    return `Changed: ${(details.fields as string[]).map((field) => field.replace(/_100g$/, "").replace(/_/g, " ")).join(", ")}`
  }
  return null
}

function roleName(role: unknown) {
  return role === "super_admin" ? "Super admin" : role === "editor" ? "Editor" : role === "viewer" ? "Viewer" : String(role)
}
