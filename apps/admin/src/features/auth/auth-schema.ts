import { z } from "zod"

export const signInSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password."),
})

export type SignInInput = z.infer<typeof signInSchema>

/** Access levels, enforced in the database (supabase/migrations/0005_admin_panel.sql). */
export const ADMIN_ROLES = ["viewer", "editor", "super_admin"] as const
export type AdminRole = (typeof ADMIN_ROLES)[number]

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  viewer: "Viewer",
  editor: "Editor",
  super_admin: "Super admin",
}

export const ADMIN_ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  viewer: "Sees and monitors everything and can export. Cannot change anything.",
  editor: "Full access to content, users, releases and site settings.",
  super_admin: "Everything an editor can do, plus managing the admin team.",
}

export type AdminProfile = {
  userId: string
  email: string
  fullName: string
  role: AdminRole
}
