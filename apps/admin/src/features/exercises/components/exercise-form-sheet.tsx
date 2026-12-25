import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useState, type ChangeEvent } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { NumberField } from "@/components/form/number-field"
import { SelectField } from "@/components/form/select-field"
import { SwitchField } from "@/components/form/switch-field"
import { TextField } from "@/components/form/text-field"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { uploadExerciseMedia } from "@/features/exercises/api/exercises-api"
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
  demoVideoUrl: "",
  demoThumbUrl: "",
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
    demoVideoUrl: exercise.demoVideoUrl ?? "",
    demoThumbUrl: exercise.demoThumbUrl ?? "",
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
  const [uploadingKind, setUploadingKind] = useState<"video" | "thumb" | null>(null)
  const form = useForm<ExerciseFormValues>({ resolver: zodResolver(exerciseFormSchema), defaultValues: EMPTY_EXERCISE })
  const demoVideoUrl = useWatch({ control: form.control, name: "demoVideoUrl" })
  const demoThumbUrl = useWatch({ control: form.control, name: "demoThumbUrl" })

  useEffect(() => {
    if (open) form.reset(exercise ? toFormValues(exercise) : EMPTY_EXERCISE)
  }, [open, exercise, form])

  async function handleFileUpload(kind: "video" | "thumb", event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    setUploadingKind(kind)
    try {
      const url = await uploadExerciseMedia(file, kind, form.getValues("name"))
      form.setValue(kind === "video" ? "demoVideoUrl" : "demoThumbUrl", url, { shouldDirty: true, shouldValidate: true })
      toast.success(kind === "video" ? "Demo video uploaded." : "Thumbnail uploaded.")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.")
    } finally {
      setUploadingKind(null)
    }
  }

  function handleSubmit(values: ExerciseFormValues) {
    saveExercise.mutate({ exerciseId: exercise?.id, values }, { onSuccess: () => onOpenChange(false) })
  }

  const title = readOnly ? exercise?.name : exercise ? `Edit ${exercise.name}` : "Add exercise"
  const isBusy = saveExercise.isPending || uploadingKind !== null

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

              <FieldSet>
                <FieldLegend>Demo media (optional)</FieldLegend>
                <FieldDescription>Short muted 1–2s MP4 loop (under 5 MB) shown in the exercise sheet, plus an optional still thumbnail for the grid.</FieldDescription>
                <FieldGroup className="gap-4">
                  <div className="space-y-2">
                    <FieldLabel htmlFor="demo-video-upload">Demo video (MP4)</FieldLabel>
                    {demoVideoUrl ? (
                      <video
                        src={demoVideoUrl}
                        muted
                        loop
                        autoPlay
                        playsInline
                        className="h-36 w-full rounded-lg border object-cover bg-muted"
                      />
                    ) : null}
                    {readOnly ? null : (
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex h-9 cursor-pointer items-center justify-center rounded-md border px-3 text-sm font-medium hover:bg-muted">
                          {uploadingKind === "video" ? "Uploading..." : demoVideoUrl ? "Replace MP4" : "Upload MP4"}
                          <input
                            id="demo-video-upload"
                            type="file"
                            accept="video/mp4"
                            className="sr-only"
                            disabled={uploadingKind !== null}
                            onChange={(e) => void handleFileUpload("video", e)}
                          />
                        </label>
                        {demoVideoUrl ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => form.setValue("demoVideoUrl", "", { shouldDirty: true })}
                          >
                            Remove
                          </Button>
                        ) : null}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <FieldLabel htmlFor="demo-thumb-upload">Grid thumbnail (JPG, PNG, WebP)</FieldLabel>
                    {demoThumbUrl ? (
                      <img src={demoThumbUrl} alt="Exercise thumbnail preview" className="h-28 w-28 rounded-lg border object-cover bg-muted" />
                    ) : null}
                    {readOnly ? null : (
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex h-9 cursor-pointer items-center justify-center rounded-md border px-3 text-sm font-medium hover:bg-muted">
                          {uploadingKind === "thumb" ? "Uploading..." : demoThumbUrl ? "Replace image" : "Upload image"}
                          <input
                            id="demo-thumb-upload"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            disabled={uploadingKind !== null}
                            onChange={(e) => void handleFileUpload("thumb", e)}
                          />
                        </label>
                        {demoThumbUrl ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => form.setValue("demoThumbUrl", "", { shouldDirty: true })}
                          >
                            Remove
                          </Button>
                        ) : null}
                      </div>
                    )}
                  </div>
                </FieldGroup>
              </FieldSet>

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
            <Button type="submit" form={FORM_ID} disabled={isBusy}>
              {isBusy ? <Spinner /> : null}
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