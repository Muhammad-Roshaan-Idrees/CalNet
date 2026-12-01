import { z } from "zod"

import { ADMIN_ROLES, type AdminRole } from "@/features/auth/auth-schema"

export type AdminMember = {
  userId: string
  email: string
  fullName: string
  role: AdminRole
  isActive: boolean
  addedAt: string
  lastSeenAt: string | null
}

export const addAdminSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  role: z.enum(ADMIN_ROLES),
})

export type AddAdminInput = z.infer<typeof addAdminSchema>
