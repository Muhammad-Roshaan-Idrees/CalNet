import { splitLines, type Exercise, type ExerciseFormValues, type MuscleGroup } from "@/features/exercises/exercise-schema"
import { unwrap } from "@/lib/api-error"
import { DEFAULT_PAGE_SIZE, EXPORT_ROW_LIMIT, ilikePattern, pageRange, type PaginatedResult } from "@/lib/pagination"
import { slugify } from "@/lib/slug"
import { supabase } from "@/lib/supabase"

export type ExerciseListParams = {
  searchText: string
  muscleGroup: MuscleGroup | "all"
  status: "published" | "draft" | "all"
  page: number
  pageSize?: number
}

type ExerciseRow = {
  id: string
  slug: string
  name: string
  muscle_group: Exercise["muscleGroup"]
  equipment: Exercise["equipment"]
  measure: Exercise["measure"]
  level: Exercise["level"]
  met_value: number | string
  instructions: string[] | null
  demo_video_url: string | null
  demo_thumb_url: string | null
  is_published: boolean
  updated_at: string
}

const EXERCISE_COLUMNS =
  "id, slug, name, muscle_group, equipment, measure, level, met_value, instructions, demo_video_url, demo_thumb_url, is_published, updated_at"
const EXERCISE_MEDIA_BUCKET = "exercise-media"
const MAX_MEDIA_BYTES = 5 * 1024 * 1024

function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    muscleGroup: row.muscle_group,
    equipment: row.equipment,
    measure: row.measure,
    level: row.level,
    metValue: Number(row.met_value),
    instructions: row.instructions ?? [],
    demoVideoUrl: row.demo_video_url,
    demoThumbUrl: row.demo_thumb_url,
    isPublished: row.is_published,
    updatedAt: row.updated_at,
  }
}

function filteredQuery({ searchText, muscleGroup, status }: Omit<ExerciseListParams, "page" | "pageSize">) {
  let query = supabase.from("catalog_exercises").select(EXERCISE_COLUMNS, { count: "exact" })
  if (muscleGroup !== "all") query = query.eq("muscle_group", muscleGroup)
  if (status !== "all") query = query.eq("is_published", status === "published")
  if (searchText.trim()) query = query.ilike("name", ilikePattern(searchText).replace(/\*/g, "%"))
  return query.order("muscle_group").order("name")
}

export async function listExercises({ page, pageSize = DEFAULT_PAGE_SIZE, ...filters }: ExerciseListParams): Promise<PaginatedResult<Exercise>> {
  const [from, to] = pageRange(page, pageSize)
  const result = await filteredQuery(filters).range(from, to)
  const rows = (unwrap(result) ?? []) as ExerciseRow[]
  return { items: rows.map(toExercise), total: result.count ?? 0, page, pageSize }
}

export async function listAllExercises(filters: Omit<ExerciseListParams, "page" | "pageSize">) {
  const result = await filteredQuery(filters).range(0, EXPORT_ROW_LIMIT - 1)
  return ((unwrap(result) ?? []) as ExerciseRow[]).map(toExercise)
}

function toRow(values: ExerciseFormValues) {
  return {
    name: values.name.trim(),
    muscle_group: values.muscleGroup,
    equipment: values.equipment,
    measure: values.measure,
    level: values.level,
    met_value: values.metValue,
    instructions: splitLines(values.instructions),
    demo_video_url: values.demoVideoUrl.trim() || null,
    demo_thumb_url: values.demoThumbUrl.trim() || null,
    is_published: values.isPublished,
  }
}

export async function uploadExerciseMedia(file: File, kind: "video" | "thumb", exerciseName: string): Promise<string> {
  if (file.size > MAX_MEDIA_BYTES) {
    throw new Error("Keep media files under 5 MB.")
  }
  const allowed =
    kind === "video" ? ["video/mp4"] : ["image/jpeg", "image/png", "image/webp"]
  if (!allowed.includes(file.type)) {
    throw new Error(kind === "video" ? "Upload an MP4 video file." : "Upload a JPG, PNG, or WebP image.")
  }
  const ext = file.type === "video/mp4" ? "mp4" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg"
  const base = slugify(exerciseName || "exercise") || "exercise"
  const path = `${kind}s/${base}-${Date.now()}.${ext}`

  const { error } = await supabase.storage.from(EXERCISE_MEDIA_BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: true,
  })
  if (error) throw new Error(error.message)

  const { data } = supabase.storage.from(EXERCISE_MEDIA_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

export async function createExercise(values: ExerciseFormValues): Promise<Exercise> {
  const baseSlug = slugify(values.name)
  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = attempt === 0 ? baseSlug : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
    const result = await supabase.from("catalog_exercises").insert({ ...toRow(values), slug }).select(EXERCISE_COLUMNS).single()
    if (result.error?.code === "23505" && result.error.message.includes("slug")) continue
    return toExercise(unwrap(result) as ExerciseRow)
  }
  throw new Error("Couldn't create a unique id for this exercise. Try a slightly different name.")
}

export async function updateExercise(exerciseId: string, values: ExerciseFormValues): Promise<Exercise> {
  const result = await supabase.from("catalog_exercises").update(toRow(values)).eq("id", exerciseId).select(EXERCISE_COLUMNS).maybeSingle()
  const row = unwrap(result) as ExerciseRow | null
  if (!row) throw new Error("This exercise no longer exists, or your access level can't change it.")
  return toExercise(row)
}

export async function setExercisePublished(exerciseId: string, isPublished: boolean) {
  const result = await supabase.from("catalog_exercises").update({ is_published: isPublished }).eq("id", exerciseId).select("id").maybeSingle()
  if (!unwrap(result)) throw new Error("This exercise no longer exists, or your access level can't change it.")
}

export async function deleteExercise(exerciseId: string) {
  const result = await supabase.from("catalog_exercises").delete().eq("id", exerciseId).select("id").maybeSingle()
  if (!unwrap(result)) throw new Error("This exercise no longer exists, or your access level can't delete it.")
}