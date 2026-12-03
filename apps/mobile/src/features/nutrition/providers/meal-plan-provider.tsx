import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';
import { addDaysToKey, getTodayKey } from '@/lib/dates';
import { createId } from '@/lib/mock-network';

import { FOOD_CATALOGUE } from '../data/food-catalogue';
import type { MealType } from '../nutrition-types';
import { buildEntryFromFood, type NewDiaryEntry } from './nutrition-provider';

export type PlannedItem = NewDiaryEntry & { id: string };

type MealPlanStore = {
  getPlan: (date: string) => PlannedItem[];
  plannedDates: ReadonlySet<string>;
  /** Dates whose plan has already been moved to the diary (once only, FR-38). */
  isAddedToDiary: (date: string) => boolean;
  addItem: (item: NewDiaryEntry) => void;
  removeItem: (date: string, id: string) => void;
  copyPlan: (from: string, to: string) => void;
  markAddedToDiary: (date: string) => void;
};

const MealPlanContext = createContext<MealPlanStore | null>(null);

function samplePlan(date: string): PlannedItem[] {
  const picks: [MealType, string, number][] = [
    ['breakfast', 'omelette', 1],
    ['breakfast', 'roti', 1],
    ['lunch', 'daal-masoor', 1],
    ['lunch', 'boiled-rice', 1],
    ['dinner', 'chicken-tikka', 1],
    ['dinner', 'roti', 1],
    ['snacks', 'fruit-chaat', 1],
  ];
  return picks.flatMap(([meal, foodId, quantity]) => {
    const food = FOOD_CATALOGUE.find((item) => item.id === foodId);
    return food ? [{ ...buildEntryFromFood(food, food.servings[0].id, quantity, meal, date), id: createId('plan') }] : [];
  });
}

/** Planned meals for future days, in memory for the UI prototype. */
export function MealPlanProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<PlannedItem[]>(() => (SHOW_PROTOTYPE_DATA ? samplePlan(addDaysToKey(getTodayKey(), 1)) : []));
  const [addedDates, setAddedDates] = useState<ReadonlySet<string>>(new Set());

  const value = useMemo<MealPlanStore>(
    () => ({
      getPlan: (date) => items.filter((item) => item.date === date),
      plannedDates: new Set(items.map((item) => item.date)),
      isAddedToDiary: (date) => addedDates.has(date),
      addItem: (item) => setItems((current) => [...current, { ...item, id: createId('plan') }]),
      removeItem: (date, id) => setItems((current) => current.filter((item) => !(item.date === date && item.id === id))),
      copyPlan: (from, to) =>
        setItems((current) => [
          ...current.filter((item) => item.date !== to),
          ...current.filter((item) => item.date === from).map((item) => ({ ...item, id: createId('plan'), date: to })),
        ]),
      markAddedToDiary: (date) => setAddedDates((current) => new Set(current).add(date)),
    }),
    [items, addedDates],
  );

  return <MealPlanContext value={value}>{children}</MealPlanContext>;
}

export function useMealPlans(): MealPlanStore {
  const value = use(MealPlanContext);
  if (!value) throw new Error('useMealPlans must be used inside <MealPlanProvider>.');
  return value;
}
