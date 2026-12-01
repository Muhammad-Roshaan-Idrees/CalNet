import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form"

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"

type SwitchFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  description: string
  disabled?: boolean
}

export function SwitchField<TValues extends FieldValues>({ control, name, label, description, disabled }: SwitchFieldProps<TValues>) {
  const inputId = `field-${String(name).replace(/\./g, "-")}`

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Field orientation="horizontal" className="rounded-lg border p-3">
          <div className="flex flex-1 flex-col gap-0.5">
            <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
            <FieldDescription>{description}</FieldDescription>
          </div>
          <Switch id={inputId} checked={Boolean(field.value)} onCheckedChange={field.onChange} disabled={disabled} />
        </Field>
      )}
    />
  )
}
