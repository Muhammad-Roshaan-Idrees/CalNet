import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm } from "react-hook-form"

import { NumberField } from "@/components/form/number-field"
import { SelectField } from "@/components/form/select-field"
import { SwitchField } from "@/components/form/switch-field"
import { TextField } from "@/components/form/text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { useSaveExercise } from "@/features/exercises/api/exercises-queries"
import {
  EQUIPMENT_LABELS,
  exerciseFormSchema,
  LEVEL_LABELS,
  MEASURE_LABELS,
  MUSCLE_GROUP_LABELS,
  type Exercise,
  type ExerciseFormValues,
} from "@/features/exercises/exercise-schema"

const FORM_ID = "exercise-form"

const EMPTY_EXERCISE: ExerciseFormValues = {
  name: "",
  muscleGroup: "chest",
  equipment: "none",
  measure: "reps",
  level: "beginner",
  metValue: Number.NaN,
  instructions: "",
  isPublished: false,
}

function toFormValues(exercise: Exercise): ExerciseFormValues {
  return {
    name: exercise.name,
    muscleGroup: exercise.muscleGroup,
    equipment: exercise.equipment,
    measure: exercise.measure,
    level: exercise.level,
    metValue: exercise.metValue,
    instructions: exercise.instructions.join("\n"),
    isPublished: exercise.isPublished,
  }
}

type ExerciseFormSheetProps = {
  open: boolean
  exercise: Exercise | null
  readOnly: boolean
  onOpenChange: (open: boolean) => void
}

export function ExerciseFormSheet({ open, exercise, readOnly, onOpenChange }: ExerciseFormSheetProps) {
  const saveExercise = useSaveExercise()
  const form = useForm<ExerciseFormValues>({ resolver: zodResolver(exerciseFormSchema), defaultValues: EMPTY_EXERCISE })

  useEffect(() => {
    if (open) form.reset(exercise ? toFormValues(exercise) : EMPTY_EXERCISE)
  }, [open, exercise, form])

  function handleSubmit(values: ExerciseFormValues) {
    saveExercise.mutate({ exerciseId: exercise?.id, values }, { onSuccess: () => onOpenChange(false) })
  }

  const title = readOnly ? exercise?.name : exercise ? `Edit ${exercise.name}` : "Add exercise"

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            {readOnly ? "You have view-only access." : "Published exercises appear in the app's exercise library."}
          </SheetDescription>
        </SheetHeader>

        <form id={FORM_ID} className="px-4" onSubmit={form.handleSubmit(handleSubmit)} noValidate>
          <fieldset disabled={readOnly} className="contents">
            <FieldGroup>
              <FieldSet>
                <FieldLegend>Exercise</FieldLegend>
                <FieldGroup className="gap-5">
                  <TextField control={form.control} name="name" label="Name" placeholder="Goblet squat" />
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SelectField control={form.control} name="muscleGroup" label="Muscle group" options={MUSCLE_GROUP_LABELS} />
                    <SelectField control={form.control} name="equipment" label="Equipment" options={EQUIPMENT_LABELS} />
                    <SelectField control={form.control} name="measure" label="Measured by" options={MEASURE_LABELS} />
                    <SelectField control={form.control} name="level" label="Level" options={LEVEL_LABELS} />
                  </div>
                  <NumberField
                    control={form.control}
                    name="metValue"
                    label="MET value"
                    description="Effort compared with resting (1). Used to estimate calories burned, e.g. walking 4.3, push-ups 3.8, skipping 11."
                  />
                </FieldGroup>
              </FieldSet>

              <TextField
                control={form.control}
                name="instructions"
                label="How to do it"
                description="One step per line, up to 10."
                multiline
                rows={5}
              />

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
            <Button type="submit" form={FORM_ID} disabled={saveExercise.isPending}>
              {saveExercise.isPending ? <Spinner /> : null}
              {exercise ? "Save changes" : "Add exercise"}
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
