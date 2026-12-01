import { useQuery } from "@tanstack/react-query"
import { MoreHorizontalIcon, PowerIcon, PowerOffIcon, UserMinusIcon } from "lucide-react"
import { useState } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { DataPanel } from "@/components/data-table/data-panel"
import { QueryErrorRow } from "@/components/data-table/query-error"
import { TableSkeletonRows } from "@/components/data-table/table-skeleton-rows"
import { PageHeader } from "@/components/layout/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { AdminMember } from "@/features/admins/admin-schema"
import { adminListQuery, useRemoveAdmin, useUpdateAdmin } from "@/features/admins/api/admins-queries"
import { AddAdminDialog } from "@/features/admins/components/add-admin-dialog"
import { useCurrentAdmin, usePermissions } from "@/features/auth/auth-context"
import { ADMIN_ROLE_DESCRIPTIONS, ADMIN_ROLE_LABELS, ADMIN_ROLES, type AdminRole } from "@/features/auth/auth-schema"
import { formatRelativeTime, getInitials } from "@/lib/format"

const COLUMN_COUNT = 4

function RoleGuide() {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Access levels</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          {ADMIN_ROLES.map((role) => (
            <div key={role} className="flex flex-col gap-1">
              <dt className="font-medium">{ADMIN_ROLE_LABELS[role]}</dt>
              <dd className="text-muted-foreground">{ADMIN_ROLE_DESCRIPTIONS[role]}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}

export function AdminTeamPage() {
  const currentAdmin = useCurrentAdmin()
  const { canManageTeam } = usePermissions()
  const adminsQuery = useQuery(adminListQuery())
  const updateAdmin = useUpdateAdmin()
  const removeAdmin = useRemoveAdmin()
  const [adminToRemove, setAdminToRemove] = useState<AdminMember | null>(null)

  return (
    <>
      <PageHeader
        title="Admin team"
        description={
          canManageTeam
            ? "Who can sign in to this console and what they can do. Changes apply the next time they load a page."
            : "Who can sign in to this console. Only a super admin can change the team."
        }
        actions={canManageTeam ? <AddAdminDialog /> : null}
      />

      <RoleGuide />

      <DataPanel>
        {adminsQuery.isError ? (
          <QueryErrorRow error={adminsQuery.error} onRetry={() => adminsQuery.refetch()} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Admin</TableHead>
                <TableHead className="hidden sm:table-cell">Last active</TableHead>
                <TableHead className="w-44">Access</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adminsQuery.isPending ? <TableSkeletonRows columnCount={COLUMN_COUNT} rowCount={3} /> : null}
              {adminsQuery.data?.map((admin) => {
                const isYou = admin.userId === currentAdmin.userId
                const canChange = canManageTeam && !isYou
                return (
                  <TableRow key={admin.userId} className={admin.isActive ? undefined : "opacity-60"}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                            {getInitials(admin.fullName) || admin.email[0]?.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="grid leading-tight">
                          <span className="flex items-center gap-2 font-medium">
                            {admin.fullName}
                            {isYou ? <Badge variant="secondary">You</Badge> : null}
                            {admin.isActive ? null : <StatusBadge tone="neutral">Disabled</StatusBadge>}
                          </span>
                          <span className="text-xs text-muted-foreground">{admin.email}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {admin.lastSeenAt ? formatRelativeTime(admin.lastSeenAt) : "Never"}
                    </TableCell>
                    <TableCell>
                      {canChange ? (
                        <Select
                          value={admin.role}
                          disabled={updateAdmin.isPending}
                          onValueChange={(role) => updateAdmin.mutate({ admin, role: role as AdminRole })}
                        >
                          <SelectTrigger size="sm" className="w-full" aria-label={`Access level for ${admin.email}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent position="popper">
                            {ADMIN_ROLES.map((role) => (
                              <SelectItem key={role} value={role}>
                                {ADMIN_ROLE_LABELS[role]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="text-sm">{ADMIN_ROLE_LABELS[admin.role]}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {canChange ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${admin.fullName}`}>
                              <MoreHorizontalIcon />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => updateAdmin.mutate({ admin, isActive: !admin.isActive })}>
                              {admin.isActive ? <PowerOffIcon /> : <PowerIcon />}
                              {admin.isActive ? "Disable access" : "Enable access"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => setAdminToRemove(admin)}>
                              <UserMinusIcon />
                              Remove from team
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </DataPanel>

      <ConfirmDialog
        open={adminToRemove !== null}
        title={`Remove ${adminToRemove?.fullName}?`}
        description="They lose access to this console straight away. Their CalNet app account is not affected, and their past actions stay in the activity log."
        confirmLabel="Remove admin"
        destructive
        onOpenChange={(open) => !open && setAdminToRemove(null)}
        onConfirm={() => adminToRemove && removeAdmin.mutate(adminToRemove)}
      />
    </>
  )
}
