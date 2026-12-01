import { zodResolver } from "@hookform/resolvers/zod"
import { UserPlusIcon } from "lucide-react"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"

import { TextField } from "@/components/form/text-field"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { addAdminSchema, type AddAdminInput } from "@/features/admins/admin-schema"
import { useAddAdmin } from "@/features/admins/api/admins-queries"
import { ADMIN_ROLE_DESCRIPTIONS, ADMIN_ROLE_LABELS, ADMIN_ROLES } from "@/features/auth/auth-schema"

const DEFAULT_VALUES: AddAdminInput = { email: "", role: "viewer" }

export function AddAdminDialog() {
  const [open, setOpen] = useState(false)
  const addAdmin = useAddAdmin()
  const form = useForm<AddAdminInput>({ resolver: zodResolver(addAdminSchema), defaultValues: DEFAULT_VALUES })

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) {
      form.reset(DEFAULT_VALUES)
      addAdmin.reset()
    }
  }

  function handleSubmit(values: AddAdminInput) {
    addAdmin.mutate(values, {
      onSuccess: () => handleOpenChange(false),
      onError: (error) => form.setError("email", { message: error.message }),
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <UserPlusIcon data-icon="inline-start" />
          Add admin
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={form.handleSubmit(handleSubmit)} noValidate className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>Add an admin</DialogTitle>
            <DialogDescription>
              They need a verified CalNet account first (sign up in the app). Then they sign in here with the same
              email and password.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <TextField control={form.control} name="email" label="Their CalNet email" type="email" placeholder="name@example.com" />
            <Controller
              name="role"
              control={form.control}
              render={({ field }) => (
                <FieldSet>
                  <FieldLegend variant="label">Access level</FieldLegend>
                  <RadioGroup name={field.name} value={field.value} onValueChange={field.onChange}>
                    {ADMIN_ROLES.map((role) => (
                      <FieldLabel key={role} htmlFor={`add-admin-role-${role}`}>
                        <Field orientation="horizontal">
                          <FieldContent>
                            <FieldTitle>{ADMIN_ROLE_LABELS[role]}</FieldTitle>
                            <FieldDescription>{ADMIN_ROLE_DESCRIPTIONS[role]}</FieldDescription>
                          </FieldContent>
                          <RadioGroupItem value={role} id={`add-admin-role-${role}`} />
                        </Field>
                      </FieldLabel>
                    ))}
                  </RadioGroup>
                </FieldSet>
              )}
            />
          </FieldGroup>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={addAdmin.isPending}>
              {addAdmin.isPending ? <Spinner /> : null}
              Add admin
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
