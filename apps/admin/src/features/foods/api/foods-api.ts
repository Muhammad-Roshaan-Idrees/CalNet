import { recordActivity } from "@/features/activity/api/activity-api"
import type {
  Food,
  FoodCategory,
  FoodFormValues,
  FoodStatus,
} from "@/features/foods/food-schema"
import { createId, simulateLatency } from "@/lib/mock-latency"
import { includesText, paginate } from "@/lib/pagination"
import { mockFoods } from "@/mocks/mock-foods"

// TODO(supabase): replace with the `foods` table (catalogue rows where owner_id is null).
const foodsTable = [...mockFoods]

export type FoodListParams = {
  searchText: string
  category: FoodCategory | "all"
  status: FoodStatus | "all"
  page: number
  pageSize?: number
}

export async function listFoods({ searchText, category, status, page, pageSize }: FoodListParams) {
  await simulateLatency()

  const matchingFoods = foodsTable
    .filter(
      (food) =>
        (category === "all" || food.category === category) &&
        (status === "all" || food.status === status) &&
        (includesText(food.name, searchText) || includesText(food.urduName, searchText))
    )
    .sort((first, second) => first.name.localeCompare(second.name))

  return paginate(matchingFoods, page, pageSize)
}

function toFoodRecord(values: FoodFormValues) {
  return { ...values, urduName: values.urduName || undefined }
}

export async function createFood(values: FoodFormValues): Promise<Food> {
  await simulateLatency()

  const duplicate = foodsTable.some(
    (food) => food.name.toLowerCase() === values.name.toLowerCase()
  )
  if (duplicate) throw new Error(`“${values.name}” is already in the catalogue.`)

  const food: Food = {
    ...toFoodRecord(values),
    id: createId("food"),
    updatedAt: new Date().toISOString(),
  }
  foodsTable.push(food)
  recordActivity(food.status === "published" ? "food.published" : "food.created", food.name)
  return food
}

export async function updateFood(foodId: string, values: FoodFormValues): Promise<Food> {
  await simulateLatency()

  const foodIndex = foodsTable.findIndex((food) => food.id === foodId)
  const existingFood = foodsTable[foodIndex]
  if (!existingFood) throw new Error("This food no longer exists.")

  const updatedFood: Food = {
    ...existingFood,
    ...toFoodRecord(values),
    updatedAt: new Date().toISOString(),
  }
  foodsTable[foodIndex] = updatedFood

  const justPublished = existingFood.status === "draft" && updatedFood.status === "published"
  recordActivity(justPublished ? "food.published" : "food.updated", updatedFood.name)
  return updatedFood
}

export async function deleteFood(foodId: string): Promise<Food> {
  await simulateLatency()

  const foodIndex = foodsTable.findIndex((food) => food.id === foodId)
  if (foodIndex === -1) throw new Error("This food no longer exists.")

  const [deletedFood] = foodsTable.splice(foodIndex, 1) as [Food]

  recordActivity("food.deleted", deletedFood.name)
  return deletedFood
}

export async function getFoodStats() {
  await simulateLatency()

  return {
    totalFoods: foodsTable.length,
    draftFoods: foodsTable.filter((food) => food.status === "draft").length,
    recentDrafts: foodsTable
      .filter((food) => food.status === "draft")
      .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
      .slice(0, 4),
  }
}
