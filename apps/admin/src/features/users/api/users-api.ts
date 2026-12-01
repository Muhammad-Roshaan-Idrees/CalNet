import { USER_GOALS, type User, type UserGoal, type UserStatus } from "@/features/users/user-schema"
import { unwrap } from "@/lib/api-error"
import { DEFAULT_PAGE_SIZE, EXPORT_ROW_LIMIT, type PaginatedResult } from "@/lib/pagination"
import { supabase } from "@/lib/supabase"

export type UserListParams = {
  searchText: string
  status: UserStatus | "all"
  page: number
  pageSize?: number
}

type UserRow = {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  status: UserStatus
  setup_completed: boolean
  goal: string | null
  country: string | null
  city: string | null
  calorie_target: number | null
  created_at: string
  last_sign_in_at: string | null
  suspended_reason: string | null
  suspended_at: string | null
  is_admin: boolean
  total_count: number
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name || row.email.split("@")[0] || "Unnamed",
    avatarUrl: row.avatar_url,
    status: row.status,
    setupCompleted: row.setup_completed,
    goal: USER_GOALS.includes(row.goal as UserGoal) ? (row.goal as UserGoal) : null,
    country: row.country,
    city: row.city,
    calorieTarget: row.calorie_target,
    joinedAt: row.created_at,
    lastSignInAt: row.last_sign_in_at,
    suspendedReason: row.suspended_reason,
    suspendedAt: row.suspended_at,
    isAdmin: row.is_admin,
  }
}

async function fetchUserRows(searchText: string, status: string, limit: number, offset: number) {
  const rows = unwrap(
    await supabase.rpc("admin_list_users", {
      p_search: searchText.trim(),
      p_status: status,
      p_limit: limit,
      p_offset: offset,
    })
  ) as UserRow[] | null
  return rows ?? []
}

export async function listUsers({ searchText, status, page, pageSize = DEFAULT_PAGE_SIZE }: UserListParams): Promise<PaginatedResult<User>> {
  const rows = await fetchUserRows(searchText, status, pageSize, (page - 1) * pageSize)
  return { items: rows.map(toUser), total: Number(rows[0]?.total_count ?? 0), page, pageSize }
}

export async function listAllUsers(searchText: string, status: UserStatus | "all") {
  return (await fetchUserRows(searchText, status, EXPORT_ROW_LIMIT, 0)).map(toUser)
}

export async function setUserSuspended(userId: string, suspend: boolean, reason?: string) {
  unwrap(
    await supabase.rpc("admin_set_user_suspended", {
      p_user_id: userId,
      p_suspend: suspend,
      p_reason: reason ?? null,
    })
  )
}
