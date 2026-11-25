import type { AdminMember } from "@/features/admins/admin-schema"
import { daysAgo } from "@/mocks/seeded-random"

export const CURRENT_ADMIN = {
  id: "adm_0001",
  fullName: "Roshaan Idrees",
  email: "admin@calnet.app",
} as const

export const mockAdmins: AdminMember[] = [
  { ...CURRENT_ADMIN, level: "root", invitationPending: false, lastActiveAt: daysAgo(0, 4) },
  { id: "adm_0002", fullName: "Hira Siddiqui", email: "hira@calnet.app", level: "editor", invitationPending: false, lastActiveAt: daysAgo(0, 95) },
  { id: "adm_0003", fullName: "Usman Raza", email: "usman@calnet.app", level: "editor", invitationPending: false, lastActiveAt: daysAgo(2, 30) },
  { id: "adm_0004", fullName: "Dr. Sana Malik", email: "sana.malik@calnet.app", level: "viewer", invitationPending: false, lastActiveAt: daysAgo(6, 12) },
  { id: "adm_0005", fullName: "Pending invite", email: "nutrition.team@calnet.app", level: "viewer", invitationPending: true, lastActiveAt: null },
]
