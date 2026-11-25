import { z } from "zod"

export const USER_ROLES = ["customer", "expert", "admin"] as const
export const USER_STATUSES = ["active", "unverified", "suspended"] as const
export const NUTRITION_GOALS = ["lose_weight", "maintain", "gain_muscle"] as const

export const userSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.email(),
  city: z.string(),
  role: z.enum(USER_ROLES),
  status: z.enum(USER_STATUSES),
  goal: z.enum(NUTRITION_GOALS),
  mealsLogged: z.number().int().nonnegative(),
  joinedAt: z.iso.datetime(),
  lastActiveAt: z.iso.datetime(),
})

export const userUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter at least 2 characters.")
    .max(80, "Keep the name under 80 characters."),
  role: z.enum(USER_ROLES),
  status: z.enum(USER_STATUSES),
})

export type User = z.infer<typeof userSchema>
export type UserRole = (typeof USER_ROLES)[number]
export type UserStatus = (typeof USER_STATUSES)[number]
export type NutritionGoal = (typeof NUTRITION_GOALS)[number]
export type UserUpdateInput = z.infer<typeof userUpdateSchema>

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  customer: "Customer",
  expert: "Expert",
  admin: "Admin",
}

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  active: "Active",
  unverified: "Unverified",
  suspended: "Suspended",
}

export const NUTRITION_GOAL_LABELS: Record<NutritionGoal, string> = {
  lose_weight: "Lose weight",
  maintain: "Maintain",
  gain_muscle: "Gain muscle",
}
