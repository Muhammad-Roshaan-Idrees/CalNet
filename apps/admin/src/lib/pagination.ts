export const DEFAULT_PAGE_SIZE = 10

/** Most rows a single CSV export fetches. */
export const EXPORT_ROW_LIMIT = 5000

export type PaginatedResult<TItem> = {
  items: TItem[]
  total: number
  page: number
  pageSize: number
}

/** Supabase `.range()` bounds for a 1-based page. */
export function pageRange(page: number, pageSize = DEFAULT_PAGE_SIZE): [from: number, to: number] {
  const from = (Math.max(1, page) - 1) * pageSize
  return [from, from + pageSize - 1]
}

/** Escapes text for a PostgREST `ilike` filter inside `.or()`. */
export function ilikePattern(searchText: string) {
  const cleaned = searchText.trim().replace(/[%_,()\\*]/g, " ").replace(/\s+/g, " ")
  return `*${cleaned}*`
}
