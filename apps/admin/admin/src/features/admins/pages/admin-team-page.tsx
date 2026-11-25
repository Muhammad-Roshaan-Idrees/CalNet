import { useQuery } from "@tanstack/react-query"

import { DataPanel } from "@/components/data-table/data-panel"
import { TableSkeletonRows } from "@/components/data-table/table-skeleton-rows"
import { PageHeader } from "@/components/layout/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ADMIN_LEVEL_LABELS, ADMIN_LEVELS, type AdminLevel } from "@/features/admins/admin-schema"
import { adminListQuery, useChangeAdminLevel } from "@/features/admins/api/admins-queries"
import { InviteAdminDialog } from "@/features/admins/components/invite-admin-dialog"
import { formatRelativeTime, getInitials } from "@/lib/format"
import { CURRENT_ADMIN } from "@/mocks/mock-admins"

const COLUMN_COUNT = 3

export function AdminTeamPage() {
  const adminsQuery = useQuery(adminListQuery())
  const changeAdminLevel = useChangeAdminLevel()

  return (
    <>
      <PageHeader
        title="Admin team"
        description="People who can sign in to this console. Viewers read, Editors change content, Root admins also manage this team."
        actions={<InviteAdminDialog />}
      />

      <DataPanel>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Admin</TableHead>
              <TableHead className="hidden sm:table-cell">Last active</TableHead>
              <TableHead className="w-44">Access</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {adminsQuery.isPending ? <TableSkeletonRows columnCount={COLUMN_COUNT} rowCount={4} /> : null}
            {adminsQuery.data?.map((admin) => {
              const isCurrentAdmin = admin.id === CURRENT_ADMIN.id
              return (
                <TableRow key={admin.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8">
                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                          {admin.invitationPending ? "?" : getInitials(admin.fullName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="grid leading-tight">
                        <span className="flex items-center gap-2 font-medium">
                          {admin.invitationPending ? admin.email : admin.fullName}
                          {isCurrentAdmin ? <Badge variant="secondary">You</Badge> : null}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {admin.invitationPending ? "Invitation sent" : admin.email}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {admin.invitationPending ? (
                      <StatusBadge tone="warning">Pending</StatusBadge>
                    ) : admin.lastActiveAt ? (
                      formatRelativeTime(admin.lastActiveAt)
                    ) : (
                      "Never"
                    )}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={admin.level}
                      disabled={isCurrentAdmin || changeAdminLevel.isPending}
                      onValueChange={(level) =>
                        changeAdminLevel.mutate({ adminId: admin.id, level: level as AdminLevel })
                      }
                    >
                      <SelectTrigger
                        size="sm"
                        className="w-full"
                        aria-label={`Access level for ${admin.email}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper">
                        {ADMIN_LEVELS.map((level) => (
                          <SelectItem key={level} value={level}>
                            {ADMIN_LEVEL_LABELS[level]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DataPanel>
    </>
  )
}
