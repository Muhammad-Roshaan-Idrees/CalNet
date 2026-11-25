import { recordActivity } from "@/features/activity/api/activity-api"
import type {
  AdminInviteInput,
  AdminLevel,
  AdminMember,
} from "@/features/admins/admin-schema"
import { createId, simulateLatency } from "@/lib/mock-latency"
import { CURRENT_ADMIN, mockAdmins } from "@/mocks/mock-admins"

// TODO(supabase): replace with the `admin_members` table and an invite Edge Function.
const adminsTable = [...mockAdmins]

export async function listAdmins() {
  await simulateLatency()
  return [...adminsTable]
}

export async function inviteAdmin({ email, level }: AdminInviteInput): Promise<AdminMember> {
  await simulateLatency()

  if (adminsTable.some((admin) => admin.email === email)) {
    throw new Error(`${email} is already on the admin team.`)
  }

  const invitedAdmin: AdminMember = {
    id: createId("adm"),
    fullName: "Pending invite",
    email,
    level,
    invitationPending: true,
    lastActiveAt: null,
  }
  adminsTable.push(invitedAdmin)
  recordActivity("admin.invited", email)
  return invitedAdmin
}

export async function changeAdminLevel(adminId: string, level: AdminLevel): Promise<AdminMember> {
  await simulateLatency()

  if (adminId === CURRENT_ADMIN.id) {
    throw new Error("You can't change your own access level.")
  }

  const adminIndex = adminsTable.findIndex((admin) => admin.id === adminId)
  const existingAdmin = adminsTable[adminIndex]
  if (!existingAdmin) throw new Error("This admin no longer exists.")

  const updatedAdmin = { ...existingAdmin, level }
  adminsTable[adminIndex] = updatedAdmin
  recordActivity("admin.role_changed", updatedAdmin.email)
  return updatedAdmin
}
