import { z } from "zod"

/** Same values as the app (apps/mobile/src/features/fitness/fitness-types.ts). */
export const MUSCLE_GROUPS = ["chest", "back", "legs", "shoulders", "arms", "core", "cardio", "flexibility"] as const
export const EQUIPMENT = ["none", "dumbbells", "barbell", "machine", "band"] as const
export const MEASURES = ["reps", "time"] as const
export const LEVELS = ["beginner", "intermediate", "advanced"] as const

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number]
export type Equipment = (typeof EQUIPMENT)[number]
export type Measure = (typeof MEASURES)[number]
export type Level = (typeof LEVELS)[number]

export type Exercise = {
  id: string
  slug: string
  name: string
  muscleGroup: MuscleGroup
  equipment: Equipment
  measure: Measure
  level: Level
  metValue: number
  instructions: string[]
  demoVideoUrl: string | null
  demoThumbUrl: string | null
  isPublished: boolean
  updatedAt: string
}

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: "Chest",
  back: "Back",
  legs: "Legs",
  shoulders: "Shoulders",
  arms: "Arms",
  core: "Core",
  cardio: "Cardio",
  flexibility: "Flexibility",
}

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  none: "No equipment",
  dumbbells: "Dumbbells",
  barbell: "Barbell",
  machine: "Machine",
  band: "Resistance band",
}

export const MEASURE_LABELS: Record<Measure, string> = {
  reps: "Reps (with optional weight)",
  time: "Time (seconds)",
}

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
}

const optionalUrl = z
  .string()
  .trim()
  .refine((val) => val === "" || /^https?:\/\/.+/.test(val), "Enter a valid URL starting with http:// or https://")

export const exerciseFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the exercise name.").max(60, "Keep the name under 60 characters."),
  muscleGroup: z.enum(MUSCLE_GROUPS),
  equipment: z.enum(EQUIPMENT),
  measure: z.enum(MEASURES),
  level: z.enum(LEVELS),
  metValue: z
    .number({ error: "Enter the MET value." })
    .min(1, "MET is at least 1 (resting).")
    .max(20, "MET above 20 isn't realistic."),
  /** One step per line in the form. */
  instructions: z
    .string()
    .max(2000, "Keep the steps shorter.")
    .refine((text) => splitLines(text).length <= 10, "Up to 10 steps."),
  demoVideoUrl: optionalUrl,
  demoThumbUrl: optionalUrl,
  isPublished: z.boolean(),
})

export type ExerciseFormValues = z.infer<typeof exerciseFormSchema>

export function splitLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}