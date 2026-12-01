import { useQuery } from "@tanstack/react-query"
import { HistoryIcon } from "lucide-react"

import { DataPanel, DataToolbar } from "@/components/data-table/data-panel"
import { ExportButton } from "@/components/data-table/export-button"
import { FilterSelect } from "@/components/data-table/filter-select"
import { QueryErrorRow } from "@/components/data-table/query-error"
import { SearchField } from "@/components/data-table/search-field"
import { TablePagination } from "@/components/data-table/table-pagination"
import { PageHeader } from "@/components/layout/page-header"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  ACTIVITY_CATEGORY_LABELS,
  describeAction,
  describeDetails,
  type ActivityCategory,
  type ActivityEntry,
} from "@/features/activity/activity-schema"
import { listAllActivity } from "@/features/activity/api/activity-api"
import { activityListQuery } from "@/features/activity/api/activity-queries"
import { ActivityFeed } from "@/features/activity/components/activity-feed"
import { useUrlFilters } from "@/hooks/use-url-filters"
import type { CsvColumn } from "@/lib/csv"
import { formatDate } from "@/lib/format"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"

const DEFAULT_FILTERS = { search: "", category: "all" }
const ACTIVITY_PAGE_SIZE = DEFAULT_PAGE_SIZE * 2

const CSV_COLUMNS: CsvColumn<ActivityEntry>[] = [
  { header: "When", value: (entry) => entry.createdAt },
  { header: "Admin", value: (entry) => entry.actorName },
  { header: "Admin email", value: (entry) => entry.actorEmail },
  { header: "Action", value: (entry) => entry.action },
  { header: "Description", value: (entry) => describeAction(entry.action) },
  { header: "Area", value: (entry) => ACTIVITY_CATEGORY_LABELS[entry.category] },
  { header: "Item", value: (entry) => entry.targetLabel },
  { header: "Details", value: (entry) => describeDetails(entry) },
]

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
  const listFilters = { searchText: filters.search, category: filters.category as ActivityCategory | "all" }
  const activityQuery = useQuery(activityListQuery({ ...listFilters, page, pageSize: ACTIVITY_PAGE_SIZE }))
  const entries = activityQuery.data?.items ?? []

  return (
    <>
      <PageHeader
        title="Activity log"
        description="Every change an admin makes, newest first. Entries can't be edited or deleted, by anyone."
        actions={<ExportButton entity="activity-log" columns={CSV_COLUMNS} fetchRows={() => listAllActivity(listFilters)} />}
      />

      <DataPanel>
        <DataToolbar>
          <SearchField value={filters.search} onValueChange={(value) => setFilter("search", value)} placeholder="Search admin or item" />
          <div className="flex flex-1 sm:justify-end">
            <FilterSelect
              label="Filter by area"
              allLabel="All areas"
              value={listFilters.category}
              options={ACTIVITY_CATEGORY_LABELS}
              onValueChange={(value) => setFilter("category", value)}
            />
          </div>
        </DataToolbar>

        {activityQuery.isError ? <QueryErrorRow error={activityQuery.error} onRetry={() => activityQuery.refetch()} /> : null}

        {activityQuery.isPending ? <ActivityFeed entries={undefined} isLoading timeFormat="clock" skeletonCount={8} /> : null}

        {activityQuery.isSuccess && entries.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <HistoryIcon />
              </EmptyMedia>
              <EmptyTitle>No matching activity</EmptyTitle>
              <EmptyDescription>Changes made in the admin console show up here.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : null}

        <div className="flex flex-col gap-6">
          {groupByDay(entries).map(([dayLabel, dayEntries]) => (
            <section key={dayLabel} aria-label={dayLabel} className="flex flex-col gap-2">
              <h2 className="px-2 text-xs font-semibold text-muted-foreground">{dayLabel}</h2>
              <ActivityFeed entries={dayEntries} isLoading={false} timeFormat="clock" showDetails />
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
