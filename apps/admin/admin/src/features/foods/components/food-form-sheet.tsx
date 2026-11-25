import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { Controller, useForm, useWatch, type Control, type FieldPath } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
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
import { Switch } from "@/components/ui/switch"
import { useSaveFood } from "@/features/foods/api/foods-queries"
import {
  caloriesFromMacros,
  FOOD_CATEGORY_LABELS,
  foodFormSchema,
  type Food,
  type FoodFormValues,
} from "@/features/foods/food-schema"

const FORM_ID = "food-form"
/** Label and macro calories can drift (fibre, rounding); flag only big gaps. */
const CALORIE_MISMATCH_TOLERANCE = 0.2

const EMPTY_FOOD: FoodFormValues = {
  name: "",
  urduName: "",
  category: "curries",
  servingLabel: "",
  servingGrams: Number.NaN,
  calories: Number.NaN,
  proteinGrams: Number.NaN,
  carbsGrams: Number.NaN,
  fatGrams: Number.NaN,
  status: "draft",
}

function toFormValues(food: Food): FoodFormValues {
  return { ...food, urduName: food.urduName ?? "" }
}

type NumberFieldName = Extract<
  FieldPath<FoodFormValues>,
  "servingGrams" | "calories" | "proteinGrams" | "carbsGrams" | "fatGrams"
>

function NumberField({
  control,
  name,
  label,
  unit,
}: {
  control: Control<FoodFormValues>
  name: NumberFieldName
  label: string
  unit: string
}) {
  const inputId = `food-${name}`

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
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
              value={Number.isNaN(field.value) ? "" : field.value}
              onChange={(event) => field.onChange(event.target.valueAsNumber)}
              onBlur={field.onBlur}
              aria-invalid={fieldState.invalid}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>{unit}</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
        </Field>
      )}
    />
  )
}

function CalorieCheck({ control }: { control: Control<FoodFormValues> }) {
  const [calories, proteinGrams, carbsGrams, fatGrams] = useWatch({
    control,
    name: ["calories", "proteinGrams", "carbsGrams", "fatGrams"],
  })
  const macrosEntered = [proteinGrams, carbsGrams, fatGrams].every(Number.isFinite)
  if (!macrosEntered) {
    return <FieldDescription>We'll compare the macros with the calories once all three are filled in.</FieldDescription>
  }

  const macroCalories = caloriesFromMacros({ proteinGrams, carbsGrams, fatGrams })
  const isMismatch =
    Number.isFinite(calories) &&
    calories > 0 &&
    Math.abs(macroCalories - calories) / calories > CALORIE_MISMATCH_TOLERANCE

  return (
    <FieldDescription className={isMismatch ? "text-warning" : undefined} aria-live="polite">
      Macros add up to <span className="font-medium tabular-nums">{macroCalories} kcal</span>.
      {isMismatch ? " That's far from the calories above, so double-check for a typo." : null}
    </FieldDescription>
  )
}

type FoodFormSheetProps = {
  open: boolean
  food: Food | null
  onOpenChange: (open: boolean) => void
}

export function FoodFormSheet({ open, food, onOpenChange }: FoodFormSheetProps) {
  const saveFood = useSaveFood()
  const form = useForm<FoodFormValues>({
    resolver: zodResolver(foodFormSchema),
    defaultValues: EMPTY_FOOD,
  })

  useEffect(() => {
    if (open) form.reset(food ? toFormValues(food) : EMPTY_FOOD)
  }, [open, food, form])

  function handleSubmit(values: FoodFormValues) {
    saveFood.mutate({ foodId: food?.id, values }, { onSuccess: () => onOpenChange(false) })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{food ? `Edit ${food.name}` : "Add food"}</SheetTitle>
          <SheetDescription>
            Values are per serving. Published foods show up in the app's search right away.
          </SheetDescription>
        </SheetHeader>

        <form id={FORM_ID} className="px-4" onSubmit={form.handleSubmit(handleSubmit)} noValidate>
          <FieldGroup>
            <FieldSet>
              <FieldLegend>Food</FieldLegend>
              <FieldGroup className="gap-5">
                <Controller
                  name="name"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="food-name">Name</FieldLabel>
                      <Input {...field} id="food-name" placeholder="Chicken karahi" autoComplete="off" aria-invalid={fieldState.invalid} />
                      {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                    </Field>
                  )}
                />
                <Controller
                  name="urduName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="food-urdu-name">Urdu name (optional)</FieldLabel>
                      <Input {...field} id="food-urdu-name" dir="rtl" lang="ur" autoComplete="off" aria-invalid={fieldState.invalid} />
                      <FieldDescription>Helps people who search in Urdu.</FieldDescription>
                      {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                    </Field>
                  )}
                />
                <Controller
                  name="category"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="food-category">Category</FieldLabel>
                      <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="food-category" aria-invalid={fieldState.invalid}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper">
                          {Object.entries(FOOD_CATEGORY_LABELS).map(([category, label]) => (
                            <SelectItem key={category} value={category}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                    </Field>
                  )}
                />
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldLegend>Serving</FieldLegend>
              <div className="grid gap-5 sm:grid-cols-2">
                <Controller
                  name="servingLabel"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="food-serving-label">Serving size</FieldLabel>
                      <Input {...field} id="food-serving-label" placeholder="1 bowl" autoComplete="off" aria-invalid={fieldState.invalid} />
                      {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                    </Field>
                  )}
                />
                <NumberField control={form.control} name="servingGrams" label="Weight" unit="g" />
              </div>
            </FieldSet>

            <FieldSet>
              <FieldLegend>Nutrition per serving</FieldLegend>
              <FieldGroup className="gap-5">
                <NumberField control={form.control} name="calories" label="Calories" unit="kcal" />
                <div className="grid gap-5 sm:grid-cols-3">
                  <NumberField control={form.control} name="proteinGrams" label="Protein" unit="g" />
                  <NumberField control={form.control} name="carbsGrams" label="Carbs" unit="g" />
                  <NumberField control={form.control} name="fatGrams" label="Fat" unit="g" />
                </div>
                <CalorieCheck control={form.control} />
              </FieldGroup>
            </FieldSet>

            <Controller
              name="status"
              control={form.control}
              render={({ field }) => (
                <Field orientation="horizontal" className="rounded-lg border p-3">
                  <div className="flex flex-1 flex-col gap-0.5">
                    <FieldLabel htmlFor="food-published">Publish to the app</FieldLabel>
                    <FieldDescription>Leave off to keep it as a draft for review.</FieldDescription>
                  </div>
                  <Switch
                    id="food-published"
                    checked={field.value === "published"}
                    onCheckedChange={(checked) => field.onChange(checked ? "published" : "draft")}
                  />
                </Field>
              )}
            />
          </FieldGroup>
        </form>

        <SheetFooter>
          <Button type="submit" form={FORM_ID} disabled={saveFood.isPending}>
            {saveFood.isPending ? <Spinner /> : null}
            {food ? "Save changes" : "Add food"}
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
