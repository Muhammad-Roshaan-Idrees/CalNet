import { useQuery } from "@tanstack/react-query"
import { HistoryIcon } from "lucide-react"

import { DataPanel, DataToolbar } from "@/components/data-table/data-panel"
import { SearchField } from "@/components/data-table/search-field"
import { TablePagination } from "@/components/data-table/table-pagination"
import { PageHeader } from "@/components/layout/page-header"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_LABELS,
  type ActivityCategory,
  type ActivityEntry,
} from "@/features/activity/activity-schema"
import { activityListQuery } from "@/features/activity/api/activity-queries"
import { ActivityFeed } from "@/features/activity/components/activity-feed"
import { useUrlFilters } from "@/hooks/use-url-filters"
import { formatDate } from "@/lib/format"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"

const DEFAULT_FILTERS = { search: "", category: "all" }
const ACTIVITY_PAGE_SIZE = DEFAULT_PAGE_SIZE * 2

function groupByDay(entries: ActivityEntry[]) {
  const groups = new Map<string, ActivityEntry[]>()
  for (const entry of entries) {
    const dayLabel = formatDate(entry.createdAt)
    groups.set(dayLabel, [...(groups.get(dayLabel) ?? []), entry])
  }
  return [...groups.entries()]
}

export function ActivityLogPage() {
  const { filters, page, setFilter, setPage } = useUrlFilters(DEFAULT_FILTERS)
  const activityQuery = useQuery(
    activityListQuery({
      searchText: filters.search,
      category: filters.category as ActivityCategory | "all",
      page,
      pageSize: ACTIVITY_PAGE_SIZE,
    })
  )
  const entries = activityQuery.data?.items ?? []

  return (
    <>
      <PageHeader
        title="Activity log"
        description="Every change an admin makes, newest first. Use it to trace who edited what, and when."
      />

      <DataPanel>
        <DataToolbar>
          <Tabs value={filters.category} onValueChange={(value) => setFilter("category", value)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              {ACTIVITY_CATEGORIES.map((category) => (
                <TabsTrigger key={category} value={category}>
                  {ACTIVITY_CATEGORY_LABELS[category]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex flex-1 sm:justify-end">
            <SearchField
              value={filters.search}
              onValueChange={(value) => setFilter("search", value)}
              placeholder="Search admin or item"
            />
          </div>
        </DataToolbar>

        {activityQuery.isPending ? <ActivityFeed entries={undefined} isLoading timeFormat="clock" skeletonCount={8} /> : null}

        {!activityQuery.isPending && entries.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <HistoryIcon />
              </EmptyMedia>
              <EmptyTitle>No matching activity</EmptyTitle>
              <EmptyDescription>Try another name, or switch back to all activity.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : null}

        <div className="flex flex-col gap-6">
          {groupByDay(entries).map(([dayLabel, dayEntries]) => (
            <section key={dayLabel} aria-label={dayLabel} className="flex flex-col gap-2">
              <h2 className="px-2 text-xs font-semibold text-muted-foreground">{dayLabel}</h2>
              <ActivityFeed entries={dayEntries} isLoading={false} timeFormat="clock" />
            </section>
          ))}
        </div>

        <TablePagination
          page={page}
          pageSize={ACTIVITY_PAGE_SIZE}
          total={activityQuery.data?.total ?? 0}
          itemLabel="events"
          onPageChange={setPage}
        />
      </DataPanel>
    </>
  )
}
