import type { ReactNode } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { UserStatusBadge } from "@/features/users/components/user-status-badge"
import { USER_GOAL_LABELS, type User } from "@/features/users/user-schema"
import { formatDate, formatNumber, formatRelativeTime, formatTime, getInitials } from "@/lib/format"

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b py-2.5 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

type UserDetailsSheetProps = {
  user: User | null
  canEdit: boolean
  onOpenChange: (open: boolean) => void
  onToggleSuspended: (user: User) => void
}

/** Read-only account summary. Personal health data stays with the user; admins see only what they need. */
export function UserDetailsSheet({ user, canEdit, onOpenChange, onToggleSuspended }: UserDetailsSheetProps) {
  return (
    <Sheet open={user !== null} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        {user ? (
          <>
            <SheetHeader>
              <div className="flex items-center gap-3">
                <Avatar className="size-12">
                  {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt="" /> : null}
                  <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                    {getInitials(user.fullName)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid gap-0.5">
                  <SheetTitle>{user.fullName}</SheetTitle>
                  <SheetDescription>{user.email}</SheetDescription>
                </div>
              </div>
            </SheetHeader>

            <div className="flex flex-col gap-4 px-4">
              {user.status === "suspended" ? (
                <Alert variant="destructive">
                  <AlertTitle>Suspended {user.suspendedAt ? formatRelativeTime(user.suspendedAt) : ""}</AlertTitle>
                  <AlertDescription>{user.suspendedReason}</AlertDescription>
                </Alert>
              ) : null}

              <dl>
                <Detail label="Status">
                  <UserStatusBadge status={user.status} />
                </Detail>
                <Detail label="Joined">
                  {formatDate(user.joinedAt)} · {formatTime(user.joinedAt)}
                </Detail>
                <Detail label="Last sign-in">{user.lastSignInAt ? formatRelativeTime(user.lastSignInAt) : "Never"}</Detail>
                <Detail label="Profile setup">{user.setupCompleted ? "Finished" : "Not finished"}</Detail>
                <Detail label="Goal">{user.goal ? USER_GOAL_LABELS[user.goal] : "—"}</Detail>
                <Detail label="Daily target">
                  {user.calorieTarget ? <span className="tabular-nums">{formatNumber(user.calorieTarget)} kcal</span> : "—"}
                </Detail>
                <Detail label="Location">{[user.city, user.country].filter(Boolean).join(", ") || "—"}</Detail>
                <Detail label="Admin team">{user.isAdmin ? "Yes" : "No"}</Detail>
              </dl>
            </div>

            <SheetFooter>
              {canEdit && !user.isAdmin ? (
                <Button
                  variant={user.status === "suspended" ? "default" : "destructive"}
                  onClick={() => onToggleSuspended(user)}
                >
                  {user.status === "suspended" ? "Restore access" : "Suspend account"}
                </Button>
              ) : null}
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
