import type { AddAdminInput, AdminMember } from "@/features/admins/admin-schema"
import type { AdminRole } from "@/features/auth/auth-schema"
import { unwrap } from "@/lib/api-error"
import { supabase } from "@/lib/supabase"

type AdminMemberRow = {
  user_id: string
  email: string
  full_name: string
  role: AdminRole
  is_active: boolean
  created_at: string
  last_seen_at: string | null
}

const ROLE_ORDER: Record<AdminRole, number> = { super_admin: 0, editor: 1, viewer: 2 }

export async function listAdmins(): Promise<AdminMember[]> {
  const result = await supabase
    .from("admin_members")
    .select("user_id, email, full_name, role, is_active, created_at, last_seen_at")
    .order("created_at")
  const rows = (unwrap(result) ?? []) as AdminMemberRow[]
  return rows
    .map((row) => ({
      userId: row.user_id,
      email: row.email,
      fullName: row.full_name || row.email,
      role: row.role,
      isActive: row.is_active,
      addedAt: row.created_at,
      lastSeenAt: row.last_seen_at,
    }))
    .sort((first, second) => Number(second.isActive) - Number(first.isActive) || ROLE_ORDER[first.role] - ROLE_ORDER[second.role])
}

export async function addAdmin({ email, role }: AddAdminInput) {
  unwrap(await supabase.rpc("admin_add_member", { p_email: email, p_role: role }))
}

export async function updateAdmin(userId: string, changes: { role?: AdminRole; isActive?: boolean }) {
  unwrap(
    await supabase.rpc("admin_update_member", {
      p_user_id: userId,
      p_role: changes.role ?? null,
      p_is_active: changes.isActive ?? null,
    })
  )
}

export async function removeAdmin(userId: string) {
  unwrap(await supabase.rpc("admin_remove_member", { p_user_id: userId }))
}
