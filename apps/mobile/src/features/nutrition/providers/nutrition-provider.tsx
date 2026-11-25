import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react';

import { addDaysToKey, getTodayKey } from '@/lib/dates';
import { createId } from '@/lib/mock-network';

import { FOOD_CATALOGUE } from '../data/food-catalogue';
import { roundNutrients, scaleNutrients, sumNutrients } from '../lib/nutrient-math';
import type { DiaryEntry, Food, MealType, Nutrients } from '../nutrition-types';

/**
 * Client-side store for the food diary and personal food library (WBS 3.5.3–3.5.5).
 * Holds data in memory for the frontend phase; the same actions will call the API later.
 */

export type NewDiaryEntry = Omit<DiaryEntry, 'id' | 'loggedAt'>;

type NutritionStore = {
  entries: DiaryEntry[];
  personalFoods: Food[];
  recentFoodIds: string[];
  getEntriesForDate: (date: string) => DiaryEntry[];
  getTotalsForDate: (date: string) => Nutrients;
  getEntry: (entryId: string) => DiaryEntry | undefined;
  findFood: (foodId: string) => Food | undefined;
  addEntry: (entry: NewDiaryEntry) => void;
  addEntries: (entries: NewDiaryEntry[]) => void;
  updateEntry: (entryId: string, changes: Partial<NewDiaryEntry>) => void;
  deleteEntry: (entryId: string) => void;
  savePersonalFood: (food: Food) => void;
  deletePersonalFood: (foodId: string) => void;
};

const NutritionStoreContext = createContext<NutritionStore | null>(null);

export function NutritionStoreProvider({ children, shouldSeedDemoData }: { children: ReactNode; shouldSeedDemoData: boolean }) {
  const [entries, setEntries] = useState<DiaryEntry[]>(() => (shouldSeedDemoData ? createDemoDiary() : []));
  const [personalFoods, setPersonalFoods] = useState<Food[]>(() => (shouldSeedDemoData ? DEMO_PERSONAL_FOODS : []));
  const [recentFoodIds, setRecentFoodIds] = useState<string[]>(() =>
    shouldSeedDemoData ? ['chai', 'roti', 'chicken-karahi', 'boiled-egg'] : [],
  );

  const rememberRecentFood = useCallback((foodId: string | null) => {
    if (!foodId) return;
    setRecentFoodIds((current) => [foodId, ...current.filter((id) => id !== foodId)].slice(0, 8));
  }, []);

  const findFood = useCallback(
    (foodId: string) =>
      personalFoods.find((food) => food.id === foodId) ?? FOOD_CATALOGUE.find((food) => food.id === foodId),
    [personalFoods],
  );

  const value = useMemo<NutritionStore>(() => {
    const getEntriesForDate = (date: string) =>
      entries.filter((entry) => entry.date === date).sort((first, second) => first.loggedAt.localeCompare(second.loggedAt));

    return {
      entries,
      personalFoods,
      recentFoodIds,
      getEntriesForDate,
      getTotalsForDate: (date) => roundNutrients(sumNutrients(getEntriesForDate(date).map((entry) => entry.nutrients))),
      getEntry: (entryId) => entries.find((entry) => entry.id === entryId),
      findFood,
      addEntry: (entry) => {
        setEntries((current) => [...current, { ...entry, id: createId('entry'), loggedAt: new Date().toISOString() }]);
        rememberRecentFood(entry.foodId);
      },
      addEntries: (newEntries) => {
        const loggedAt = new Date().toISOString();
        setEntries((current) => [
          ...current,
          ...newEntries.map((entry) => ({ ...entry, id: createId('entry'), loggedAt })),
        ]);
      },
      updateEntry: (entryId, changes) =>
        setEntries((current) => current.map((entry) => (entry.id === entryId ? { ...entry, ...changes } : entry))),
      deleteEntry: (entryId) => setEntries((current) => current.filter((entry) => entry.id !== entryId)),
      savePersonalFood: (food) =>
        setPersonalFoods((current) =>
          current.some((existing) => existing.id === food.id)
            ? current.map((existing) => (existing.id === food.id ? food : existing))
            : [food, ...current],
        ),
      deletePersonalFood: (foodId) => {
        setPersonalFoods((current) => current.filter((food) => food.id !== foodId));
        setRecentFoodIds((current) => current.filter((id) => id !== foodId));
      },
    };
  }, [entries, personalFoods, recentFoodIds, findFood, rememberRecentFood]);

  return <NutritionStoreContext value={value}>{children}</NutritionStoreContext>;
}

export function useNutritionStore(): NutritionStore {
  const store = use(NutritionStoreContext);
  if (!store) throw new Error('useNutritionStore must be used inside <NutritionStoreProvider>.');
  return store;
}

/** Builds a diary entry from a food, one of its servings and a quantity. */
export function buildEntryFromFood(
  food: Food,
  servingId: string,
  quantity: number,
  meal: MealType,
  date: string,
): NewDiaryEntry {
  const serving = food.servings.find((candidate) => candidate.id === servingId) ?? food.servings[0];
  return {
    date,
    meal,
    foodId: food.id,
    foodName: food.name,
    servingId: serving.id,
    servingLabel: serving.label,
    quantity,
    nutrients: roundNutrients(scaleNutrients(serving.nutrients, quantity)),
    source: food.source,
  };
}

const DEMO_PERSONAL_FOODS: Food[] = [
  {
    id: 'personal_ammi-daal',
    name: 'Ammi’s daal mash',
    category: 'lentils',
    source: 'personal',
    servings: [
      { id: 'personal_ammi-daal-serving', label: '1 bowl', grams: 220, nutrients: { calories: 260, proteinGrams: 14, carbsGrams: 30, fatGrams: 9 } },
    ],
  },
];

/** A week of realistic entries so Today and History have something to show in demos. */
function createDemoDiary(): DiaryEntry[] {
  const today = getTodayKey();
  const plan: [dayOffset: number, meal: MealType, foodId: string, quantity: number][] = [
    [0, 'breakfast', 'paratha', 1],
    [0, 'breakfast', 'boiled-egg', 2],
    [0, 'breakfast', 'chai', 1],
    [0, 'lunch', 'chicken-karahi', 1],
    [0, 'lunch', 'roti', 2],
    [-1, 'breakfast', 'omelette', 1],
    [-1, 'breakfast', 'roti', 1],
    [-1, 'lunch', 'chicken-biryani', 1],
    [-1, 'snacks', 'samosa', 1],
    [-1, 'dinner', 'daal-masoor', 1],
    [-1, 'dinner', 'boiled-rice', 1],
    [-2, 'breakfast', 'dahi', 1],
    [-2, 'breakfast', 'banana', 1],
    [-2, 'lunch', 'chicken-tikka', 1],
    [-2, 'lunch', 'naan', 1],
    [-2, 'dinner', 'aloo-gosht', 1],
    [-2, 'dinner', 'roti', 2],
    [-3, 'breakfast', 'halwa', 1],
    [-3, 'breakfast', 'puri', 2],
    [-3, 'lunch', 'beef-nihari', 1],
    [-3, 'lunch', 'naan', 1],
    [-4, 'breakfast', 'chai', 2],
    [-4, 'lunch', 'chana-masala', 1],
    [-4, 'lunch', 'roti', 2],
    [-4, 'dinner', 'chicken-korma', 1],
    [-4, 'dinner', 'boiled-rice', 1],
    [-5, 'lunch', 'vegetable-pulao', 1],
    [-5, 'dinner', 'palak-paneer', 1],
    [-5, 'dinner', 'roti', 2],
    [-6, 'breakfast', 'omelette', 1],
    [-6, 'lunch', 'chicken-biryani', 1],
    [-6, 'dinner', 'seekh-kabab', 3],
  ];

  return plan.flatMap(([dayOffset, meal, foodId, quantity], index) => {
    const food = FOOD_CATALOGUE.find((candidate) => candidate.id === foodId);
    if (!food) return [];
    const entry = buildEntryFromFood(food, food.servings[0].id, quantity, meal, addDaysToKey(today, dayOffset));
    return [{ ...entry, id: `entry_demo_${index}`, loggedAt: new Date(Date.now() - (100 - index) * 60000).toISOString() }];
  });
}
