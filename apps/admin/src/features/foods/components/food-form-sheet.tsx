import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { useEffect } from "react"
import { useFieldArray, useForm, useFormState, useWatch, type Control } from "react-hook-form"

import { NumberField } from "@/components/form/number-field"
import { SelectField } from "@/components/form/select-field"
import { SwitchField } from "@/components/form/switch-field"
import { TextField } from "@/components/form/text-field"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldError, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { useSaveFood } from "@/features/foods/api/foods-queries"
import {
  caloriesFromMacros,
  FOOD_CATEGORY_LABELS,
  foodFormSchema,
  servingCalories,
  type Food,
  type FoodFormValues,
} from "@/features/foods/food-schema"

const FORM_ID = "food-form"
/** Label and macro calories can drift (fibre, rounding); flag only big gaps. */
const CALORIE_MISMATCH_TOLERANCE = 0.2

const EMPTY_FOOD: FoodFormValues = {
  name: "",
  alternateName: "",
  urduName: "",
  category: "curries",
  calories: Number.NaN,
  proteinGrams: Number.NaN,
  carbsGrams: Number.NaN,
  fatGrams: Number.NaN,
  servings: [
    { label: "1 bowl", grams: Number.NaN },
    { label: "100 g", grams: 100 },
  ],
  isPublished: false,
}

function toFormValues(food: Food): FoodFormValues {
  return {
    name: food.name,
    alternateName: food.alternateName ?? "",
    urduName: food.urduName ?? "",
    category: food.category,
    calories: food.calories,
    proteinGrams: food.proteinGrams,
    carbsGrams: food.carbsGrams,
    fatGrams: food.fatGrams,
    servings: food.servings.length ? food.servings : [{ label: "100 g", grams: 100 }],
    isPublished: food.isPublished,
  }
}

function CalorieCheck({ control }: { control: Control<FoodFormValues> }) {
  const [calories, proteinGrams, carbsGrams, fatGrams] = useWatch({
    control,
    name: ["calories", "proteinGrams", "carbsGrams", "fatGrams"],
  })
  if (![proteinGrams, carbsGrams, fatGrams].every(Number.isFinite)) {
    return <FieldDescription>We'll compare the macros with the calories once all three are filled in.</FieldDescription>
  }

  const macroCalories = caloriesFromMacros({ proteinGrams, carbsGrams, fatGrams })
  const isMismatch =
    Number.isFinite(calories) && calories > 0 && Math.abs(macroCalories - calories) / calories > CALORIE_MISMATCH_TOLERANCE

  return (
    <FieldDescription className={isMismatch ? "text-warning" : undefined} aria-live="polite">
      Macros add up to <span className="font-medium tabular-nums">{macroCalories} kcal</span>.
      {isMismatch ? " That's far from the calories above, so double-check for a typo." : null}
    </FieldDescription>
  )
}

function ServingCalories({ control, index }: { control: Control<FoodFormValues>; index: number }) {
  const [calories, grams] = useWatch({ control, name: ["calories", `servings.${index}.grams`] })
  const value = Number.isFinite(calories) && Number.isFinite(grams) ? servingCalories(calories, grams) : null
  return (
    <span className="w-20 shrink-0 pt-2 text-right text-sm text-muted-foreground tabular-nums">
      {value === null ? "— kcal" : `${value} kcal`}
    </span>
  )
}

function ServingsField({ control, readOnly }: { control: Control<FoodFormValues>; readOnly: boolean }) {
  const { fields, append, remove } = useFieldArray({ control, name: "servings" })
  const { errors } = useFormState({ control, name: "servings" })
  const servingsError = errors.servings?.root?.message ?? errors.servings?.message

  return (
    <FieldSet>
      <FieldLegend>Servings</FieldLegend>
      <FieldDescription>What people pick when they log it. The app works out the nutrition from the grams.</FieldDescription>
      <div className="flex flex-col gap-3">
        {fields.map((serving, index) => (
          <div key={serving.id} className="flex items-start gap-2">
            <div className="flex-1">
              <TextField control={control} name={`servings.${index}.label`} label={`Serving ${index + 1} name`} hideLabel placeholder="1 plate" />
            </div>
            <div className="w-28">
              <NumberField control={control} name={`servings.${index}.grams`} label={`Serving ${index + 1} weight`} unit="g" hideLabel />
            </div>
            <ServingCalories control={control} index={index} />
            {readOnly ? null : (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove serving ${index + 1}`}
                disabled={fields.length === 1}
                onClick={() => remove(index)}
              >
                <Trash2Icon />
              </Button>
            )}
          </div>
        ))}
      </div>
      {servingsError ? <FieldError>{servingsError}</FieldError> : null}
      {readOnly || fields.length >= 10 ? null : (
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => append({ label: "", grams: Number.NaN })}>
          <PlusIcon data-icon="inline-start" />
          Add serving
        </Button>
      )}
    </FieldSet>
  )
}

type FoodFormSheetProps = {
  open: boolean
  food: Food | null
  readOnly: boolean
  onOpenChange: (open: boolean) => void
}

export function FoodFormSheet({ open, food, readOnly, onOpenChange }: FoodFormSheetProps) {
  const saveFood = useSaveFood()
  const form = useForm<FoodFormValues>({ resolver: zodResolver(foodFormSchema), defaultValues: EMPTY_FOOD })

  useEffect(() => {
    if (open) form.reset(food ? toFormValues(food) : EMPTY_FOOD)
  }, [open, food, form])

  function handleSubmit(values: FoodFormValues) {
    saveFood.mutate({ foodId: food?.id, values }, { onSuccess: () => onOpenChange(false) })
  }

  const title = readOnly ? food?.name : food ? `Edit ${food.name}` : "Add food"

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            {readOnly
              ? "You have view-only access."
              : "Enter nutrition per 100 g. Published foods appear in the app's food search."}
          </SheetDescription>
        </SheetHeader>

        <form id={FORM_ID} className="px-4" onSubmit={form.handleSubmit(handleSubmit)} noValidate>
          <fieldset disabled={readOnly} className="contents">
            <FieldGroup>
              <FieldSet>
                <FieldLegend>Food</FieldLegend>
                <FieldGroup className="gap-5">
                  <TextField control={form.control} name="name" label="Name" placeholder="Chicken karahi" />
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField control={form.control} name="alternateName" label="Also known as (optional)" placeholder="Other common name" />
                    <TextField control={form.control} name="urduName" label="Urdu name (optional)" dir="rtl" lang="ur" />
                  </div>
                  <SelectField control={form.control} name="category" label="Category" options={FOOD_CATEGORY_LABELS} />
                </FieldGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend>Nutrition per 100 g</FieldLegend>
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

              <ServingsField control={form.control} readOnly={readOnly} />

              <SwitchField
                control={form.control}
                name="isPublished"
                label="Published in the app"
                description="Off keeps it as a draft that only admins can see."
              />
            </FieldGroup>
          </fieldset>
        </form>

        <SheetFooter>
          {readOnly ? null : (
            <Button type="submit" form={FORM_ID} disabled={saveFood.isPending}>
              {saveFood.isPending ? <Spinner /> : null}
              {food ? "Save changes" : "Add food"}
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {readOnly ? "Close" : "Cancel"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
