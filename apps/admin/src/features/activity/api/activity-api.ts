import { ACTIVITY_CATEGORIES, type ActivityCategory, type ActivityEntry } from "@/features/activity/activity-schema"
import { unwrap } from "@/lib/api-error"
import { DEFAULT_PAGE_SIZE, EXPORT_ROW_LIMIT, ilikePattern, pageRange, type PaginatedResult } from "@/lib/pagination"
import { supabase } from "@/lib/supabase"

export type ActivityListParams = {
  searchText: string
  category: ActivityCategory | "all"
  page: number
  pageSize?: number
}

type ActivityRow = {
  id: number
  actor_name: string | null
  actor_email: string | null
  action: string
  entity_type: string
  entity_label: string | null
  details: Record<string, unknown> | null
  created_at: string
}

const ACTIVITY_COLUMNS = "id, actor_name, actor_email, action, entity_type, entity_label, details, created_at"

function toEntry(row: ActivityRow): ActivityEntry {
  return {
    id: row.id,
    actorName: row.actor_name || row.actor_email || "An admin",
    actorEmail: row.actor_email,
    action: row.action,
    category: (ACTIVITY_CATEGORIES.includes(row.entity_type as ActivityCategory) ? row.entity_type : "admin") as ActivityCategory,
    targetLabel: row.entity_label,
    details: row.details ?? {},
    createdAt: row.created_at,
  }
}

function filteredQuery({ searchText, category }: Omit<ActivityListParams, "page" | "pageSize">) {
  let query = supabase.from("admin_activity_log").select(ACTIVITY_COLUMNS, { count: "exact" })
  if (category !== "all") query = query.eq("entity_type", category)
  if (searchText.trim()) {
    const pattern = ilikePattern(searchText)
    query = query.or(`actor_name.ilike.${pattern},actor_email.ilike.${pattern},entity_label.ilike.${pattern}`)
  }
  return query.order("created_at", { ascending: false }).order("id", { ascending: false })
}

export async function listActivity({ page, pageSize = DEFAULT_PAGE_SIZE, ...filters }: ActivityListParams): Promise<PaginatedResult<ActivityEntry>> {
  const [from, to] = pageRange(page, pageSize)
  const result = await filteredQuery(filters).range(from, to)
  const rows = (unwrap(result) ?? []) as ActivityRow[]
  return { items: rows.map(toEntry), total: result.count ?? 0, page, pageSize }
}

export async function listAllActivity(filters: Omit<ActivityListParams, "page" | "pageSize">) {
  const result = await filteredQuery(filters).range(0, EXPORT_ROW_LIMIT - 1)
  return ((unwrap(result) ?? []) as ActivityRow[]).map(toEntry)
}

export async function listRecentActivity(limit: number) {
  // Sign-ins are left out here (they stay in the full log) so real changes are visible.
  const result = await supabase
    .from("admin_activity_log")
    .select(ACTIVITY_COLUMNS)
    .neq("action", "admin.signed_in")
    .order("created_at", { ascending: false })
    .limit(limit)
  return ((unwrap(result) ?? []) as ActivityRow[]).map(toEntry)
}
