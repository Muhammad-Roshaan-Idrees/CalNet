import {
  FOOD_CATEGORIES,
  type Food,
  type FoodCategory,
  type FoodFormValues,
  type FoodServing,
  type FoodStatus,
} from "@/features/foods/food-schema"
import { unwrap } from "@/lib/api-error"
import { DEFAULT_PAGE_SIZE, EXPORT_ROW_LIMIT, ilikePattern, pageRange, type PaginatedResult } from "@/lib/pagination"
import { slugify } from "@/lib/slug"
import { supabase } from "@/lib/supabase"

export type FoodListParams = {
  searchText: string
  category: FoodCategory | "all"
  status: FoodStatus | "all"
  page: number
  pageSize?: number
}

type FoodRow = {
  id: string
  slug: string
  name: string
  alternate_name: string | null
  urdu_name: string | null
  category: string
  calories_100g: number | string
  protein_100g: number | string
  carbs_100g: number | string
  fat_100g: number | string
  servings: FoodServing[] | null
  is_published: boolean
  updated_at: string
}

const FOOD_COLUMNS =
  "id, slug, name, alternate_name, urdu_name, category, calories_100g, protein_100g, carbs_100g, fat_100g, servings, is_published, updated_at"

function toFood(row: FoodRow): Food {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    alternateName: row.alternate_name,
    urduName: row.urdu_name,
    category: (FOOD_CATEGORIES.includes(row.category as FoodCategory) ? row.category : "snacks") as FoodCategory,
    calories: Number(row.calories_100g),
    proteinGrams: Number(row.protein_100g),
    carbsGrams: Number(row.carbs_100g),
    fatGrams: Number(row.fat_100g),
    servings: Array.isArray(row.servings) ? row.servings : [],
    isPublished: row.is_published,
    updatedAt: row.updated_at,
  }
}

function filteredQuery({ searchText, category, status }: Omit<FoodListParams, "page" | "pageSize">) {
  let query = supabase.from("catalog_foods").select(FOOD_COLUMNS, { count: "exact" })
  if (category !== "all") query = query.eq("category", category)
  if (status !== "all") query = query.eq("is_published", status === "published")
  if (searchText.trim()) {
    const pattern = ilikePattern(searchText)
    query = query.or(`name.ilike.${pattern},alternate_name.ilike.${pattern},urdu_name.ilike.${pattern}`)
  }
  return query.order("name")
}

export async function listFoods({ page, pageSize = DEFAULT_PAGE_SIZE, ...filters }: FoodListParams): Promise<PaginatedResult<Food>> {
  const [from, to] = pageRange(page, pageSize)
  const result = await filteredQuery(filters).range(from, to)
  const rows = (unwrap(result) ?? []) as FoodRow[]
  return { items: rows.map(toFood), total: result.count ?? 0, page, pageSize }
}

export async function listAllFoods(filters: Omit<FoodListParams, "page" | "pageSize">) {
  const result = await filteredQuery(filters).range(0, EXPORT_ROW_LIMIT - 1)
  return ((unwrap(result) ?? []) as FoodRow[]).map(toFood)
}

function toRow(values: FoodFormValues) {
  return {
    name: values.name.trim(),
    alternate_name: values.alternateName.trim() || null,
    urdu_name: values.urduName.trim() || null,
    category: values.category,
    calories_100g: values.calories,
    protein_100g: values.proteinGrams,
    carbs_100g: values.carbsGrams,
    fat_100g: values.fatGrams,
    servings: values.servings.map((serving) => ({ label: serving.label.trim(), grams: serving.grams })),
    is_published: values.isPublished,
  }
}

export async function createFood(values: FoodFormValues): Promise<Food> {
  const baseSlug = slugify(values.name)
  // The name is unique, so the slug rarely clashes; when it does, add a short suffix.
  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = attempt === 0 ? baseSlug : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
    const result = await supabase.from("catalog_foods").insert({ ...toRow(values), slug }).select(FOOD_COLUMNS).single()
    if (result.error?.code === "23505" && result.error.message.includes("slug")) continue
    return toFood(unwrap(result) as FoodRow)
  }
  throw new Error("Couldn't create a unique id for this food. Try a slightly different name.")
}

export async function updateFood(foodId: string, values: FoodFormValues): Promise<Food> {
  const result = await supabase.from("catalog_foods").update(toRow(values)).eq("id", foodId).select(FOOD_COLUMNS).maybeSingle()
  const row = unwrap(result) as FoodRow | null
  if (!row) throw new Error("This food no longer exists, or your access level can't change it.")
  return toFood(row)
}

export async function setFoodPublished(foodId: string, isPublished: boolean) {
  const result = await supabase.from("catalog_foods").update({ is_published: isPublished }).eq("id", foodId).select("id").maybeSingle()
  if (!unwrap(result)) throw new Error("This food no longer exists, or your access level can't change it.")
}

export async function deleteFood(foodId: string) {
  const result = await supabase.from("catalog_foods").delete().eq("id", foodId).select("id").maybeSingle()
  if (!unwrap(result)) throw new Error("This food no longer exists, or your access level can't delete it.")
}
