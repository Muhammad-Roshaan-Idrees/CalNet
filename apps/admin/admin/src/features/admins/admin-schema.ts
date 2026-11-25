import { z } from "zod"

/** Admin access levels from the WBS: Viewer reads, Editor changes content, Root manages admins. */
export const ADMIN_LEVELS = ["viewer", "editor", "root"] as const

export const adminMemberSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.email(),
  level: z.enum(ADMIN_LEVELS),
  invitationPending: z.boolean(),
  lastActiveAt: z.iso.datetime().nullable(),
})

export const adminInviteSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  level: z.enum(ADMIN_LEVELS),
})

export type AdminLevel = (typeof ADMIN_LEVELS)[number]
export type AdminMember = z.infer<typeof adminMemberSchema>
export type AdminInviteInput = z.infer<typeof adminInviteSchema>

export const ADMIN_LEVEL_LABELS: Record<AdminLevel, string> = {
  viewer: "Viewer",
  editor: "Editor",
  root: "Root",
}

export const ADMIN_LEVEL_DESCRIPTIONS: Record<AdminLevel, string> = {
  viewer: "Can view users, foods and logs.",
  editor: "Can also edit users and the food catalogue.",
  root: "Full access, including the admin team.",
}
