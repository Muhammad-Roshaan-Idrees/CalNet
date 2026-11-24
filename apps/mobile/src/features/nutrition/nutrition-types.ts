export type Nutrients = {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
};

export type NutritionTargets = {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
};

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export const MEAL_TYPES: readonly { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snacks', label: 'Snacks' },
];

export type FoodCategory =
  | 'breads'
  | 'rice'
  | 'curries'
  | 'lentils'
  | 'grills'
  | 'breakfast'
  | 'snacks'
  | 'fruits'
  | 'dairy'
  | 'drinks'
  | 'desserts';

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
  breads: 'Breads',
  rice: 'Rice',
  curries: 'Curries',
  lentils: 'Daal & beans',
  grills: 'BBQ & grills',
  breakfast: 'Breakfast',
  snacks: 'Snacks',
  fruits: 'Fruits',
  dairy: 'Dairy',
  drinks: 'Drinks',
  desserts: 'Desserts',
};

/** A portion a food can be logged in, with the nutrients for one of that portion. */
export type Serving = {
  id: string;
  label: string;
  grams: number | null;
  nutrients: Nutrients;
};

export type FoodSource = 'catalogue' | 'personal';

export type Food = {
  id: string;
  name: string;
  /** Local name shown under the English name, e.g. "Chapati". */
  alternateName?: string;
  category: FoodCategory;
  source: FoodSource;
  servings: Serving[];
};

export type DiaryEntrySource = FoodSource | 'scan';

/**
 * One logged item. Name, serving and nutrients are copied at log time so the diary
 * stays correct even if a personal food is later edited or deleted.
 */
export type DiaryEntry = {
  id: string;
  /** Local date, YYYY-MM-DD. */
  date: string;
  meal: MealType;
  foodId: string | null;
  foodName: string;
  servingId: string | null;
  servingLabel: string;
  quantity: number;
  nutrients: Nutrients;
  source: DiaryEntrySource;
  loggedAt: string;
};
