import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useSetUserSuspended } from "@/features/users/api/users-queries"
import { suspendSchema, type SuspendInput, type User } from "@/features/users/user-schema"

type SuspendUserDialogProps = {
  user: User | null
  onOpenChange: (open: boolean) => void
}

/** Suspending needs a reason (kept in the activity log); restoring is a single confirmation. */
export function SuspendUserDialog({ user, onOpenChange }: SuspendUserDialogProps) {
  const setSuspended = useSetUserSuspended()
  const isRestoring = user?.status === "suspended"
  const form = useForm<SuspendInput>({ resolver: zodResolver(suspendSchema), defaultValues: { reason: "" } })

  useEffect(() => {
    if (user) form.reset({ reason: "" })
  }, [user, form])

  function close() {
    onOpenChange(false)
  }

  function submit(values?: SuspendInput) {
    if (!user) return
    setSuspended.mutate(
      { userId: user.id, suspend: !isRestoring, reason: values?.reason, name: user.fullName },
      { onSuccess: close }
    )
  }

  return (
    <Dialog open={user !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isRestoring ? `Restore ${user?.fullName}?` : `Suspend ${user?.fullName}?`}</DialogTitle>
          <DialogDescription>
            {isRestoring
              ? "They'll be able to sign in to the app again. Their data was kept."
              : "They'll be signed out everywhere and can't sign in until you restore access. Their data is kept."}
          </DialogDescription>
        </DialogHeader>

        {isRestoring ? (
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button onClick={() => submit()} disabled={setSuspended.isPending}>
              {setSuspended.isPending ? <Spinner /> : null}
              Restore access
            </Button>
          </DialogFooter>
        ) : (
          <form onSubmit={form.handleSubmit(submit)} noValidate className="flex flex-col gap-6">
            <Controller
              name="reason"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="suspend-reason">Reason</FieldLabel>
                  <Textarea {...field} id="suspend-reason" rows={3} aria-invalid={fieldState.invalid} />
                  <FieldDescription>Visible to admins in the activity log, not to the user.</FieldDescription>
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={setSuspended.isPending}>
                {setSuspended.isPending ? <Spinner /> : null}
                Suspend account
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
