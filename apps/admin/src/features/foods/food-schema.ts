import { z } from "zod"

/** Same categories as the app (apps/mobile/src/features/nutrition/nutrition-types.ts). */
export const FOOD_CATEGORIES = [
  "breads",
  "rice",
  "curries",
  "lentils",
  "grills",
  "breakfast",
  "snacks",
  "fruits",
  "dairy",
  "drinks",
  "desserts",
] as const

export const FOOD_STATUSES = ["published", "draft"] as const

export type FoodCategory = (typeof FOOD_CATEGORIES)[number]
export type FoodStatus = (typeof FOOD_STATUSES)[number]

export type FoodServing = { label: string; grams: number }

export type Food = {
  id: string
  slug: string
  name: string
  alternateName: string | null
  urduName: string | null
  category: FoodCategory
  /** Nutrition per 100 g, like the app stores it. */
  calories: number
  proteinGrams: number
  carbsGrams: number
  fatGrams: number
  servings: FoodServing[]
  isPublished: boolean
  updatedAt: string
}

const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const

const per100Field = (label: string, max: number) =>
  z
    .number({ error: `Enter ${label.toLowerCase()} per 100 g.` })
    .min(0, `${label} can't be negative.`)
    .max(max, `${label} can't be more than ${max} per 100 g.`)

export const servingSchema = z.object({
  label: z.string().trim().min(1, "Name the serving.").max(40, "Keep it under 40 characters."),
  grams: z
    .number({ error: "Enter grams." })
    .positive("Must be more than 0 g.")
    .max(3000, "Too heavy for one serving."),
})

export const foodFormSchema = z
  .object({
    name: z.string().trim().min(2, "Enter the food's name.").max(60, "Keep the name under 60 characters."),
    alternateName: z.string().trim().max(60, "Keep it under 60 characters."),
    urduName: z.string().trim().max(60, "Keep it under 60 characters."),
    category: z.enum(FOOD_CATEGORIES, { error: "Choose a category." }),
    calories: per100Field("Calories", 900),
    proteinGrams: per100Field("Protein", 100),
    carbsGrams: per100Field("Carbs", 100),
    fatGrams: per100Field("Fat", 100),
    servings: z.array(servingSchema).min(1, "Add at least one serving.").max(10, "Up to 10 servings."),
    isPublished: z.boolean(),
  })
  .refine((values) => values.proteinGrams + values.carbsGrams + values.fatGrams <= 100, {
    message: "Protein, carbs and fat together can't be more than 100 g per 100 g.",
    path: ["fatGrams"],
  })

export type FoodFormValues = z.infer<typeof foodFormSchema>

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
  breads: "Breads",
  rice: "Rice",
  curries: "Curries",
  lentils: "Daal & beans",
  grills: "BBQ & grills",
  breakfast: "Breakfast",
  snacks: "Snacks",
  fruits: "Fruits",
  dairy: "Dairy",
  drinks: "Drinks",
  desserts: "Desserts",
}

export const FOOD_STATUS_LABELS: Record<FoodStatus, string> = {
  published: "Published",
  draft: "Draft",
}

/** Calories implied by the macros (Atwater factors), used to flag typos in the form. */
export function caloriesFromMacros(macros: Pick<Food, "proteinGrams" | "carbsGrams" | "fatGrams">) {
  return Math.round(
    macros.proteinGrams * KCAL_PER_GRAM.protein +
      macros.carbsGrams * KCAL_PER_GRAM.carbs +
      macros.fatGrams * KCAL_PER_GRAM.fat
  )
}

/** Calories for a serving, from the per-100 g value. */
export function servingCalories(caloriesPer100: number, grams: number) {
  return Math.round((caloriesPer100 * grams) / 100)
}
