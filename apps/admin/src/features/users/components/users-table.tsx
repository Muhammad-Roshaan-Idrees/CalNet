import { EyeIcon, MoreHorizontalIcon, UserCheckIcon, UserXIcon } from "lucide-react"

import { TableEmptyRow } from "@/components/data-table/table-empty-row"
import { TableSkeletonRows } from "@/components/data-table/table-skeleton-rows"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { UserStatusBadge } from "@/features/users/components/user-status-badge"
import { USER_GOAL_LABELS, type User } from "@/features/users/user-schema"
import { formatDate, formatNumber, formatRelativeTime, getInitials } from "@/lib/format"

const COLUMN_COUNT = 6

type UsersTableProps = {
  users: User[] | undefined
  isLoading: boolean
  canEdit: boolean
  onView: (user: User) => void
  onToggleSuspended: (user: User) => void
}

export function UsersTable({ users, isLoading, canEdit, onView, onToggleSuspended }: UsersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden lg:table-cell">Goal</TableHead>
          <TableHead className="hidden md:table-cell">Joined</TableHead>
          <TableHead className="hidden xl:table-cell">Last sign-in</TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? <TableSkeletonRows columnCount={COLUMN_COUNT} /> : null}
        {!isLoading && users?.length === 0 ? (
          <TableEmptyRow
            columnCount={COLUMN_COUNT}
            title="No users match these filters"
            description="Try a different name or email, or clear the status filter."
          />
        ) : null}
        {users?.map((user) => (
          <TableRow key={user.id} className="cursor-pointer" onClick={() => onView(user)}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="size-8">
                  {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt="" /> : null}
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {getInitials(user.fullName)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid leading-tight">
                  <span className="flex items-center gap-2 font-medium">
                    {user.fullName}
                    {user.isAdmin ? <Badge variant="secondary">Admin</Badge> : null}
                  </span>
                  <span className="text-xs text-muted-foreground">{user.email}</span>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <UserStatusBadge status={user.status} />
            </TableCell>
            <TableCell className="hidden text-muted-foreground lg:table-cell">
              {user.goal ? USER_GOAL_LABELS[user.goal] : "—"}
              {user.calorieTarget ? (
                <span className="tabular-nums"> · {formatNumber(user.calorieTarget)} kcal</span>
              ) : null}
            </TableCell>
            <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
              {formatDate(user.joinedAt)}
            </TableCell>
            <TableCell className="hidden text-muted-foreground xl:table-cell">
              {user.lastSignInAt ? formatRelativeTime(user.lastSignInAt) : "Never"}
            </TableCell>
            <TableCell onClick={(event) => event.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${user.fullName}`}>
                    <MoreHorizontalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onView(user)}>
                    <EyeIcon />
                    View details
                  </DropdownMenuItem>
                  {canEdit && !user.isAdmin ? (
                    <>
                      <DropdownMenuSeparator />
                      {user.status === "suspended" ? (
                        <DropdownMenuItem onSelect={() => onToggleSuspended(user)}>
                          <UserCheckIcon />
                          Restore access
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem variant="destructive" onSelect={() => onToggleSuspended(user)}>
                          <UserXIcon />
                          Suspend
                        </DropdownMenuItem>
                      )}
                    </>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
