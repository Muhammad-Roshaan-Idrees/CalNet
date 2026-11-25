import { z } from "zod"

export const FOOD_CATEGORIES = [
  "breads",
  "rice",
  "curries",
  "lentils",
  "bbq",
  "snacks",
  "sweets",
  "drinks",
  "fruits",
] as const

export const FOOD_STATUSES = ["published", "draft"] as const

const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const

export const foodSchema = z.object({
  id: z.string(),
  name: z.string(),
  urduName: z.string().optional(),
  category: z.enum(FOOD_CATEGORIES),
  servingLabel: z.string(),
  servingGrams: z.number(),
  calories: z.number(),
  proteinGrams: z.number(),
  carbsGrams: z.number(),
  fatGrams: z.number(),
  status: z.enum(FOOD_STATUSES),
  updatedAt: z.iso.datetime(),
})

const gramsField = (label: string) =>
  z
    .number({ error: `Enter ${label.toLowerCase()} in g.` })
    .min(0, `${label} can't be negative.`)
    .max(500, `${label} looks too high for one serving.`)

export const foodFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the food's name.").max(60, "Keep the name under 60 characters."),
  urduName: z.string().trim().max(60, "Keep the Urdu name under 60 characters."),
  category: z.enum(FOOD_CATEGORIES, { error: "Choose a category." }),
  servingLabel: z
    .string()
    .trim()
    .min(2, "Describe the serving, for example “1 plate”.")
    .max(40, "Keep the serving under 40 characters."),
  servingGrams: z
    .number({ error: "Enter the serving weight in grams." })
    .positive("Serving weight must be more than 0 g.")
    .max(2000, "Serving weight looks too high."),
  calories: z
    .number({ error: "Enter the calories per serving." })
    .min(0, "Calories can't be negative.")
    .max(3000, "Calories look too high for one serving."),
  proteinGrams: gramsField("Protein"),
  carbsGrams: gramsField("Carbs"),
  fatGrams: gramsField("Fat"),
  status: z.enum(FOOD_STATUSES),
})

export type Food = z.infer<typeof foodSchema>
export type FoodCategory = (typeof FOOD_CATEGORIES)[number]
export type FoodStatus = (typeof FOOD_STATUSES)[number]
export type FoodFormValues = z.infer<typeof foodFormSchema>

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
  breads: "Breads",
  rice: "Rice & biryani",
  curries: "Curries",
  lentils: "Lentils & beans",
  bbq: "BBQ & grills",
  snacks: "Snacks",
  sweets: "Sweets",
  drinks: "Drinks",
  fruits: "Fruits",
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
