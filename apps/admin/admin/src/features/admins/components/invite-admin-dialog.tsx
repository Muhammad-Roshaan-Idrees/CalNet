import { zodResolver } from "@hookform/resolvers/zod"
import { UserPlusIcon } from "lucide-react"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"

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
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import {
  ADMIN_LEVEL_DESCRIPTIONS,
  ADMIN_LEVEL_LABELS,
  ADMIN_LEVELS,
  adminInviteSchema,
  type AdminInviteInput,
} from "@/features/admins/admin-schema"
import { useInviteAdmin } from "@/features/admins/api/admins-queries"

const DEFAULT_VALUES: AdminInviteInput = { email: "", level: "viewer" }

export function InviteAdminDialog() {
  const [open, setOpen] = useState(false)
  const inviteAdmin = useInviteAdmin()
  const form = useForm<AdminInviteInput>({
    resolver: zodResolver(adminInviteSchema),
    defaultValues: DEFAULT_VALUES,
  })

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) form.reset(DEFAULT_VALUES)
  }

  function handleSubmit(values: AdminInviteInput) {
    inviteAdmin.mutate(values, {
      onSuccess: () => handleOpenChange(false),
      onError: (error) => form.setError("email", { message: error.message }),
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <UserPlusIcon data-icon="inline-start" />
          Invite admin
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={form.handleSubmit(handleSubmit)} noValidate className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>Invite an admin</DialogTitle>
            <DialogDescription>They'll get an email link that expires in 15 minutes.</DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="invite-email">Work email</FieldLabel>
                  <Input
                    {...field}
                    id="invite-email"
                    type="email"
                    autoComplete="off"
                    placeholder="name@calnet.app"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />
            <Controller
              name="level"
              control={form.control}
              render={({ field }) => (
                <FieldSet>
                  <FieldLegend variant="label">Access level</FieldLegend>
                  <RadioGroup name={field.name} value={field.value} onValueChange={field.onChange}>
                    {ADMIN_LEVELS.map((level) => (
                      <FieldLabel key={level} htmlFor={`invite-level-${level}`}>
                        <Field orientation="horizontal">
                          <FieldContent>
                            <FieldTitle>{ADMIN_LEVEL_LABELS[level]}</FieldTitle>
                            <FieldDescription>{ADMIN_LEVEL_DESCRIPTIONS[level]}</FieldDescription>
                          </FieldContent>
                          <RadioGroupItem value={level} id={`invite-level-${level}`} />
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
            <Button type="submit" disabled={inviteAdmin.isPending}>
              {inviteAdmin.isPending ? <Spinner /> : null}
              Send invite
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
