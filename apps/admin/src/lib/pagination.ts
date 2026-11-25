export const DEFAULT_PAGE_SIZE = 10

export type PaginatedResult<TItem> = {
  items: TItem[]
  total: number
  page: number
  pageSize: number
}

/** Mirrors Supabase's `.range()` so swapping the mock API stays a one-file change. */
export function paginate<TItem>(
  items: TItem[],
  page: number,
  pageSize = DEFAULT_PAGE_SIZE
): PaginatedResult<TItem> {
  const startIndex = (page - 1) * pageSize

  return {
    items: items.slice(startIndex, startIndex + pageSize),
    total: items.length,
    page,
    pageSize,
  }
}

export function includesText(value: string | undefined, searchText: string) {
  return (value ?? "").toLowerCase().includes(searchText.trim().toLowerCase())
}
