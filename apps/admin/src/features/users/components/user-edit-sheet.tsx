import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { useUpdateUser } from "@/features/users/api/users-queries"
import {
  USER_ROLE_LABELS,
  USER_STATUS_LABELS,
  userUpdateSchema,
  type User,
  type UserUpdateInput,
} from "@/features/users/user-schema"
import { formatDate, formatNumber } from "@/lib/format"

type UserEditSheetProps = {
  user: User | null
  onOpenChange: (open: boolean) => void
}

const FORM_ID = "user-edit-form"

export function UserEditSheet({ user, onOpenChange }: UserEditSheetProps) {
  const updateUser = useUpdateUser()
  const form = useForm<UserUpdateInput>({
    resolver: zodResolver(userUpdateSchema),
    defaultValues: { fullName: "", role: "customer", status: "active" },
  })

  useEffect(() => {
    if (user) form.reset({ fullName: user.fullName, role: user.role, status: user.status })
  }, [user, form])

  function handleSubmit(values: UserUpdateInput) {
    if (!user) return
    updateUser.mutate({ userId: user.id, changes: values }, { onSuccess: () => onOpenChange(false) })
  }

  return (
    <Sheet open={user !== null} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Edit user</SheetTitle>
          <SheetDescription>
            {user
              ? `${user.email} · joined ${formatDate(user.joinedAt)} · ${formatNumber(user.mealsLogged)} meals logged`
              : null}
          </SheetDescription>
        </SheetHeader>

        <form id={FORM_ID} className="px-4" onSubmit={form.handleSubmit(handleSubmit)} noValidate>
          <FieldGroup>
            <Controller
              name="fullName"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="user-full-name">Full name</FieldLabel>
                  <Input {...field} id="user-full-name" autoComplete="off" aria-invalid={fieldState.invalid} />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />
            <Controller
              name="role"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="user-role">Role</FieldLabel>
                  <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="user-role" aria-invalid={fieldState.invalid}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper">
                      {Object.entries(USER_ROLE_LABELS).map(([role, label]) => (
                        <SelectItem key={role} value={role}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldDescription>Experts can take consultations once FYP-2 ships.</FieldDescription>
                </Field>
              )}
            />
            <Controller
              name="status"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="user-status">Account status</FieldLabel>
                  <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="user-status" aria-invalid={fieldState.invalid}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper">
                      {Object.entries(USER_STATUS_LABELS).map(([status, label]) => (
                        <SelectItem key={status} value={status}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldDescription>Suspended users are signed out and can't sign back in.</FieldDescription>
                </Field>
              )}
            />
          </FieldGroup>
        </form>

        <SheetFooter>
          <Button type="submit" form={FORM_ID} disabled={updateUser.isPending || !form.formState.isDirty}>
            {updateUser.isPending ? <Spinner /> : null}
            Save changes
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
