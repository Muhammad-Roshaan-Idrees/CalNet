import { z } from "zod"

/** Account state, worked out by the database (admin_list_users). */
export const USER_STATUSES = ["active", "incomplete", "unverified", "suspended"] as const
export const USER_GOALS = ["lose", "maintain", "gain"] as const

export type UserStatus = (typeof USER_STATUSES)[number]
export type UserGoal = (typeof USER_GOALS)[number]

export type User = {
  id: string
  email: string
  fullName: string
  avatarUrl: string | null
  status: UserStatus
  setupCompleted: boolean
  goal: UserGoal | null
  country: string | null
  city: string | null
  calorieTarget: number | null
  joinedAt: string
  lastSignInAt: string | null
  suspendedReason: string | null
  suspendedAt: string | null
  isAdmin: boolean
}

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  active: "Active",
  incomplete: "Setup not finished",
  unverified: "Email not verified",
  suspended: "Suspended",
}

export const USER_GOAL_LABELS: Record<UserGoal, string> = {
  lose: "Lose weight",
  maintain: "Maintain",
  gain: "Gain weight",
}

export const suspendSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Say briefly why, for example “Posting spam”.")
    .max(500, "Keep the reason under 500 characters."),
})

export type SuspendInput = z.infer<typeof suspendSchema>
