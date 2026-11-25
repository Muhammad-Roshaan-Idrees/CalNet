import { MoreHorizontalIcon, PencilIcon, UserCheckIcon, UserXIcon } from "lucide-react"

import { TableEmptyRow } from "@/components/data-table/table-empty-row"
import { TableSkeletonRows } from "@/components/data-table/table-skeleton-rows"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { UserStatusBadge } from "@/features/users/components/user-status-badge"
import { NUTRITION_GOAL_LABELS, USER_ROLE_LABELS, type User } from "@/features/users/user-schema"
import { formatDate, formatNumber, getInitials } from "@/lib/format"

const COLUMN_COUNT = 7

type UsersTableProps = {
  users: User[] | undefined
  isLoading: boolean
  onEdit: (user: User) => void
  onToggleSuspended: (user: User) => void
}

export function UsersTable({ users, isLoading, onEdit, onToggleSuspended }: UsersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden lg:table-cell">Goal</TableHead>
          <TableHead className="hidden text-right md:table-cell">Meals logged</TableHead>
          <TableHead className="hidden md:table-cell">Joined</TableHead>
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
            description="Try a different name or email, or clear the role and status filters."
          />
        ) : null}
        {users?.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="size-8">
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {getInitials(user.fullName)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid leading-tight">
                  <span className="font-medium">{user.fullName}</span>
                  <span className="text-xs text-muted-foreground">{user.email}</span>
                </div>
              </div>
            </TableCell>
            <TableCell>{USER_ROLE_LABELS[user.role]}</TableCell>
            <TableCell>
              <UserStatusBadge status={user.status} />
            </TableCell>
            <TableCell className="hidden text-muted-foreground lg:table-cell">
              {NUTRITION_GOAL_LABELS[user.goal]}
            </TableCell>
            <TableCell className="hidden text-right tabular-nums md:table-cell">
              {formatNumber(user.mealsLogged)}
            </TableCell>
            <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
              {formatDate(user.joinedAt)}
            </TableCell>
            <TableCell>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${user.fullName}`}>
                    <MoreHorizontalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onEdit(user)}>
                    <PencilIcon />
                    Edit details
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {user.status === "suspended" ? (
                    <DropdownMenuItem onSelect={() => onToggleSuspended(user)}>
                      <UserCheckIcon />
                      Reactivate
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem variant="destructive" onSelect={() => onToggleSuspended(user)}>
                      <UserXIcon />
                      Suspend
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
