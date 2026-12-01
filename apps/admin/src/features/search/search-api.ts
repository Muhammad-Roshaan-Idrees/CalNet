import { queryOptions } from "@tanstack/react-query"

import { ilikePattern } from "@/lib/pagination"
import { supabase } from "@/lib/supabase"

const RESULTS_PER_GROUP = 5

export type SearchResult = {
  id: string
  title: string
  subtitle: string
  /** Where selecting the result goes (a filtered list view). */
  url: string
}

export type SearchResults = {
  users: SearchResult[]
  foods: SearchResult[]
  exercises: SearchResult[]
  releases: SearchResult[]
  admins: SearchResult[]
}

/** One group failing (for example a table not set up yet) never hides the others. */
async function settle<TRow>(request: PromiseLike<{ data: TRow[] | null; error: unknown }>): Promise<TRow[]> {
  try {
    const { data, error } = await request
    return error || !data ? [] : data
  } catch {
    return []
  }
}

const withSearch = (path: string, term: string) => `${path}?search=${encodeURIComponent(term)}`

/** Searches users, foods, exercises, releases and the admin team at once. */
export async function searchEverything(rawTerm: string): Promise<SearchResults> {
  const term = rawTerm.trim()
  const pattern = ilikePattern(term)

  const [users, foods, exercises, releases, admins] = await Promise.all([
    settle(
      supabase.rpc("admin_list_users", { p_search: term, p_status: "all", p_limit: RESULTS_PER_GROUP, p_offset: 0 }) as unknown as PromiseLike<{
        data: { id: string; email: string; full_name: string; status: string }[] | null
        error: unknown
      }>
    ),
    settle(
      supabase
        .from("catalog_foods")
        .select("id, name, category, is_published")
        .or(`name.ilike.${pattern},alternate_name.ilike.${pattern},urdu_name.ilike.${pattern}`)
        .order("name")
        .limit(RESULTS_PER_GROUP)
    ),
    settle(
      supabase
        .from("catalog_exercises")
        .select("id, name, muscle_group, is_published")
        .ilike("name", pattern.replace(/\*/g, "%"))
        .order("name")
        .limit(RESULTS_PER_GROUP)
    ),
    settle(
      supabase
        .from("app_releases")
        .select("id, version, is_published")
        .ilike("version", pattern.replace(/\*/g, "%"))
        .order("released_at", { ascending: false })
        .limit(RESULTS_PER_GROUP)
    ),
    settle(
      supabase
        .from("admin_members")
        .select("user_id, email, full_name, role")
        .or(`full_name.ilike.${pattern},email.ilike.${pattern}`)
        .limit(RESULTS_PER_GROUP)
    ),
  ])

  const draft = (isPublished: boolean) => (isPublished ? "" : " · Draft")

  return {
    users: users.map((user) => ({
      id: user.id,
      title: user.full_name || user.email,
      subtitle: `${user.email} · ${user.status}`,
      url: withSearch("/users", user.email),
    })),
    foods: (foods as { id: string; name: string; category: string; is_published: boolean }[]).map((food) => ({
      id: food.id,
      title: food.name,
      subtitle: `${food.category}${draft(food.is_published)}`,
      url: withSearch("/foods", food.name),
    })),
    exercises: (exercises as { id: string; name: string; muscle_group: string; is_published: boolean }[]).map((exercise) => ({
      id: exercise.id,
      title: exercise.name,
      subtitle: `${exercise.muscle_group}${draft(exercise.is_published)}`,
      url: withSearch("/exercises", exercise.name),
    })),
    releases: (releases as { id: string; version: string; is_published: boolean }[]).map((release) => ({
      id: release.id,
      title: `Version ${release.version}`,
      subtitle: release.is_published ? "Published" : "Draft",
      url: "/releases",
    })),
    admins: (admins as { user_id: string; email: string; full_name: string; role: string }[]).map((admin) => ({
      id: admin.user_id,
      title: admin.full_name || admin.email,
      subtitle: `${admin.email} · ${admin.role.replace("_", " ")}`,
      url: "/team",
    })),
  }
}

export function globalSearchQuery(term: string) {
  return queryOptions({
    queryKey: ["search", term],
    queryFn: () => searchEverything(term),
    enabled: term.trim().length >= 2,
    staleTime: 15_000,
  })
}
