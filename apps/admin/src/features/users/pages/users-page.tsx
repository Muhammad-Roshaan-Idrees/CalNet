import { useQuery } from "@tanstack/react-query"
import { useState } from "react"

import { DataPanel, DataToolbar } from "@/components/data-table/data-panel"
import { ExportButton } from "@/components/data-table/export-button"
import { FilterSelect } from "@/components/data-table/filter-select"
import { QueryErrorRow } from "@/components/data-table/query-error"
import { SearchField } from "@/components/data-table/search-field"
import { TablePagination } from "@/components/data-table/table-pagination"
import { PageHeader } from "@/components/layout/page-header"
import { usePermissions } from "@/features/auth/auth-context"
import { listAllUsers } from "@/features/users/api/users-api"
import { userListQuery } from "@/features/users/api/users-queries"
import { SuspendUserDialog } from "@/features/users/components/suspend-user-dialog"
import { UserDetailsSheet } from "@/features/users/components/user-details-sheet"
import { UsersTable } from "@/features/users/components/users-table"
import { USER_GOAL_LABELS, USER_STATUS_LABELS, type User, type UserStatus } from "@/features/users/user-schema"
import { useUrlFilters } from "@/hooks/use-url-filters"
import type { CsvColumn } from "@/lib/csv"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"

const DEFAULT_FILTERS = { search: "", status: "all" }

const CSV_COLUMNS: CsvColumn<User>[] = [
  { header: "Name", value: (user) => user.fullName },
  { header: "Email", value: (user) => user.email },
  { header: "Status", value: (user) => USER_STATUS_LABELS[user.status] },
  { header: "Goal", value: (user) => (user.goal ? USER_GOAL_LABELS[user.goal] : "") },
  { header: "Daily calories", value: (user) => user.calorieTarget },
  { header: "City", value: (user) => user.city },
  { header: "Country", value: (user) => user.country },
  { header: "Joined", value: (user) => user.joinedAt },
  { header: "Last sign-in", value: (user) => user.lastSignInAt },
  { header: "Suspension reason", value: (user) => user.suspendedReason },
]

export function UsersPage() {
  const { canEdit } = usePermissions()
  const { filters, page, setFilter, setPage } = useUrlFilters(DEFAULT_FILTERS)
  const [userInView, setUserInView] = useState<User | null>(null)
  const [userToToggle, setUserToToggle] = useState<User | null>(null)

  const status = filters.status as UserStatus | "all"
  const usersQuery = useQuery(userListQuery({ searchText: filters.search, status, page }))

  return (
    <>
      <PageHeader
        title="Users"
        description={
          canEdit
            ? "Everyone with a CalNet account. Suspend accounts that break the rules; their data is kept."
            : "Everyone with a CalNet account. You have view-only access."
        }
        actions={
          <ExportButton entity="users" columns={CSV_COLUMNS} fetchRows={() => listAllUsers(filters.search, status)} />
        }
      />

      <DataPanel>
        <DataToolbar>
          <SearchField
            value={filters.search}
            onValueChange={(value) => setFilter("search", value)}
            placeholder="Search name or email"
          />
          <FilterSelect
            label="Filter by status"
            allLabel="All statuses"
            value={status}
            options={USER_STATUS_LABELS}
            onValueChange={(value) => setFilter("status", value)}
          />
        </DataToolbar>

        {usersQuery.isError ? (
          <QueryErrorRow error={usersQuery.error} onRetry={() => usersQuery.refetch()} />
        ) : (
          <UsersTable
            users={usersQuery.data?.items}
            isLoading={usersQuery.isPending}
            canEdit={canEdit}
            onView={setUserInView}
            onToggleSuspended={(user) => {
              setUserInView(null)
              setUserToToggle(user)
            }}
          />
        )}

        <TablePagination
          page={page}
          pageSize={DEFAULT_PAGE_SIZE}
          total={usersQuery.data?.total ?? 0}
          itemLabel="users"
          onPageChange={setPage}
        />
      </DataPanel>

      <UserDetailsSheet
        user={userInView}
        canEdit={canEdit}
        onOpenChange={(open) => !open && setUserInView(null)}
        onToggleSuspended={(user) => {
          setUserInView(null)
          setUserToToggle(user)
        }}
      />
      <SuspendUserDialog user={userToToggle} onOpenChange={(open) => !open && setUserToToggle(null)} />
    </>
  )
}
