import { useQuery } from "@tanstack/react-query"
import { useState } from "react"

import { DataPanel, DataToolbar } from "@/components/data-table/data-panel"
import { FilterSelect } from "@/components/data-table/filter-select"
import { SearchField } from "@/components/data-table/search-field"
import { TablePagination } from "@/components/data-table/table-pagination"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { PageHeader } from "@/components/layout/page-header"
import { useSetUserSuspended, userListQuery } from "@/features/users/api/users-queries"
import { UserEditSheet } from "@/features/users/components/user-edit-sheet"
import { UsersTable } from "@/features/users/components/users-table"
import {
  USER_ROLE_LABELS,
  USER_STATUS_LABELS,
  type User,
  type UserRole,
  type UserStatus,
} from "@/features/users/user-schema"
import { useUrlFilters } from "@/hooks/use-url-filters"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"

const DEFAULT_FILTERS = { search: "", role: "all", status: "all" }

export function UsersPage() {
  const { filters, page, setFilter, setPage } = useUrlFilters(DEFAULT_FILTERS)
  const [userBeingEdited, setUserBeingEdited] = useState<User | null>(null)
  const [userToToggle, setUserToToggle] = useState<User | null>(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const setUserSuspended = useSetUserSuspended()

  const usersQuery = useQuery(
    userListQuery({
      searchText: filters.search,
      role: filters.role as UserRole | "all",
      status: filters.status as UserStatus | "all",
      page,
    })
  )

  const isSuspending = userToToggle?.status !== "suspended"

  return (
    <>
      <PageHeader
        title="Users"
        description="Everyone with a CalNet account. Edit details, change roles, or suspend accounts that break the rules."
      />

      <DataPanel>
        <DataToolbar>
          <SearchField
            value={filters.search}
            onValueChange={(value) => setFilter("search", value)}
            placeholder="Search name or email"
          />
          <FilterSelect
            label="Filter by role"
            allLabel="All roles"
            value={filters.role as UserRole | "all"}
            options={USER_ROLE_LABELS}
            onValueChange={(value) => setFilter("role", value)}
          />
          <FilterSelect
            label="Filter by status"
            allLabel="All statuses"
            value={filters.status as UserStatus | "all"}
            options={USER_STATUS_LABELS}
            onValueChange={(value) => setFilter("status", value)}
          />
        </DataToolbar>

        <UsersTable
          users={usersQuery.data?.items}
          isLoading={usersQuery.isPending}
          onEdit={setUserBeingEdited}
          onToggleSuspended={(user) => {
            setUserToToggle(user)
            setIsConfirmOpen(true)
          }}
        />

        <TablePagination
          page={page}
          pageSize={DEFAULT_PAGE_SIZE}
          total={usersQuery.data?.total ?? 0}
          itemLabel="users"
          onPageChange={setPage}
        />
      </DataPanel>

      <UserEditSheet
        user={userBeingEdited}
        onOpenChange={(open) => !open && setUserBeingEdited(null)}
      />

      <ConfirmDialog
        open={isConfirmOpen}
        title={isSuspending ? `Suspend ${userToToggle?.fullName}?` : `Reactivate ${userToToggle?.fullName}?`}
        description={
          isSuspending
            ? "They'll be signed out everywhere and won't be able to sign in until you reactivate the account. Their data is kept."
            : "They'll be able to sign in and log meals again."
        }
        confirmLabel={isSuspending ? "Suspend account" : "Reactivate account"}
        destructive={isSuspending}
        onOpenChange={setIsConfirmOpen}
        onConfirm={() => {
          if (userToToggle) {
            setUserSuspended.mutate({ userId: userToToggle.id, suspended: isSuspending })
          }
        }}
      />
    </>
  )
}
