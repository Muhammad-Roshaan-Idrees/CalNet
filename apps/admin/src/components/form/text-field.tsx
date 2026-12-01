import type { ComponentProps } from "react"
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

type TextFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  description?: string
  disabled?: boolean
  multiline?: boolean
  rows?: number
  hideLabel?: boolean
} & Pick<ComponentProps<"input">, "placeholder" | "type" | "dir" | "lang" | "autoComplete" | "inputMode">

export function TextField<TValues extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled,
  multiline,
  rows = 4,
  hideLabel,
  ...inputProps
}: TextFieldProps<TValues>) {
  const inputId = `field-${String(name).replace(/\./g, "-")}`

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={inputId} className={hideLabel ? "sr-only" : undefined}>
            {label}
          </FieldLabel>
          {multiline ? (
            <Textarea
              {...field}
              value={field.value ?? ""}
              id={inputId}
              rows={rows}
              disabled={disabled}
              placeholder={inputProps.placeholder}
              aria-invalid={fieldState.invalid}
            />
          ) : (
            <Input
              {...field}
              value={field.value ?? ""}
              id={inputId}
              disabled={disabled}
              autoComplete="off"
              {...inputProps}
              aria-invalid={fieldState.invalid}
            />
          )}
          {description ? <FieldDescription>{description}</FieldDescription> : null}
          {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
        </Field>
      )}
    />
  )
}
