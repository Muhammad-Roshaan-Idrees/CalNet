import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"

type NumberFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  unit?: string
  description?: string
  disabled?: boolean
  /** Hide the label visually (rows in a list), keeping it for screen readers. */
  hideLabel?: boolean
}

/** A number input that stores `NaN` while empty, so zod can say "Enter …" instead of 0. */
export function NumberField<TValues extends FieldValues>({
  control,
  name,
  label,
  unit,
  description,
  disabled,
  hideLabel,
}: NumberFieldProps<TValues>) {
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
          <InputGroup>
            <InputGroupInput
              id={inputId}
              name={field.name}
              ref={field.ref}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="tabular-nums"
              disabled={disabled}
              value={typeof field.value === "number" && !Number.isNaN(field.value) ? field.value : ""}
              onChange={(event) => field.onChange(event.target.valueAsNumber)}
              onBlur={field.onBlur}
              aria-invalid={fieldState.invalid}
            />
            {unit ? (
              <InputGroupAddon align="inline-end">
                <InputGroupText>{unit}</InputGroupText>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
          {description ? <FieldDescription>{description}</FieldDescription> : null}
          {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
        </Field>
      )}
    />
  )
}
