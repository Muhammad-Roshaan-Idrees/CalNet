import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useToast } from '@/components/ui';
import { supabase } from '@/lib/supabase/client';
import { createUuid } from '@/lib/uuid';

import { FOOD_CATALOGUE } from '../data/food-catalogue';
import { roundNutrients, scaleNutrients, sumNutrients } from '../lib/nutrient-math';
import type { DiaryEntry, Food, FoodCategory, MealType, Nutrients, Serving } from '../nutrition-types';

const db = supabase as any;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const asUuid = (id: string | null | undefined) => (id && UUID_RE.test(id) ? id : null);

const CATALOG_FOOD_COLUMNS =
  'id, name, alternate_name, urdu_name, category, calories_100g, protein_100g, carbs_100g, fat_100g, servings' as const;
const DIARY_ENTRY_COLUMNS =
  'id, entry_date, meal, catalog_food_id, user_food_id, food_name, serving_label, quantity, calories, protein_g, carbs_g, fat_g, source, logged_at' as const;
const USER_FOOD_COLUMNS = 'id, name, category, servings' as const;

export type NewDiaryEntry = Omit<DiaryEntry, 'id' | 'loggedAt'>;

type NutritionStore = {
  entries: DiaryEntry[];
  personalFoods: Food[];
  catalogFoods: Food[];
  recentFoodIds: string[];
  refresh: () => Promise<void>;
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

function toDiaryEntry(row: any): DiaryEntry {
  return {
    id: row.id,
    date: row.entry_date,
    meal: row.meal as MealType,
    foodId: row.user_food_id ?? row.catalog_food_id ?? null,
    foodName: row.food_name,
    servingId: null,
    servingLabel: row.serving_label,
    quantity: Number(row.quantity),
    nutrients: {
      calories: Number(row.calories ?? 0),
      proteinGrams: Number(row.protein_g ?? 0),
      carbsGrams: Number(row.carbs_g ?? 0),
      fatGrams: Number(row.fat_g ?? 0),
    },
    source: row.source === 'plan' ? 'catalogue' : row.source,
    loggedAt: row.logged_at,
  };
}

function toPersonalFood(row: any): Food {
  const rawServings = Array.isArray(row.servings) ? row.servings : [];
  const servings: Serving[] = rawServings.map((s: any, index: number) => ({
    id: `${row.id}:s${index}`,
    label: s.label ?? '1 serving',
    grams: s.grams == null ? null : Number(s.grams),
    nutrients: {
      calories: Number(s.calories ?? 0),
      proteinGrams: Number(s.protein_g ?? 0),
      carbsGrams: Number(s.carbs_g ?? 0),
      fatGrams: Number(s.fat_g ?? 0),
    },
  }));
  return {
    id: row.id,
    name: row.name,
    category: row.category as FoodCategory,
    source: 'personal',
    servings,
  };
}

function toCatalogFood(row: any): Food {
  const cal100 = Number(row.calories_100g ?? 0);
  const pro100 = Number(row.protein_100g ?? 0);
  const carb100 = Number(row.carbs_100g ?? 0);
  const fat100 = Number(row.fat_100g ?? 0);
  const rawServings =
    Array.isArray(row.servings) && row.servings.length > 0 ? row.servings : [{ label: '100 g', grams: 100 }];

  const servings: Serving[] = rawServings.map((s: any, index: number) => {
    const grams = s.grams == null ? 100 : Number(s.grams);
    const factor = grams / 100;
    return {
      id: `${row.id}:c${index}`,
      label: s.label ?? `${grams} g`,
      grams,
      nutrients: {
        calories: s.calories != null ? Number(s.calories) : Math.round(cal100 * factor),
        proteinGrams: s.protein_g != null ? Number(s.protein_g) : Math.round(pro100 * factor * 10) / 10,
        carbsGrams: s.carbs_g != null ? Number(s.carbs_g) : Math.round(carb100 * factor * 10) / 10,
        fatGrams: s.fat_g != null ? Number(s.fat_g) : Math.round(fat100 * factor * 10) / 10,
      },
    };
  });

  return {
    id: row.id,
    name: row.name,
    alternateName: row.alternate_name ?? row.urdu_name ?? undefined,
    category: row.category as FoodCategory,
    source: 'catalogue',
    servings,
  };
}

function toEntryRow(userId: string, entry: DiaryEntry) {
  const uuidFood = asUuid(entry.foodId);
  return {
    id: entry.id,
    user_id: userId,
    entry_date: entry.date,
    meal: entry.meal,
    source: entry.source,
    catalog_food_id: entry.source === 'catalogue' ? uuidFood : null,
    user_food_id: entry.source === 'personal' ? uuidFood : null,
    food_name: entry.foodName.slice(0, 120),
    serving_label: entry.servingLabel.slice(0, 60),
    quantity: Math.min(100, Math.max(0.01, Number(entry.quantity))),
    calories: Math.max(0, Number(entry.nutrients.calories)),
    protein_g: entry.nutrients.proteinGrams == null ? null : Math.max(0, Number(entry.nutrients.proteinGrams)),
    carbs_g: entry.nutrients.carbsGrams == null ? null : Math.max(0, Number(entry.nutrients.carbsGrams)),
    fat_g: entry.nutrients.fatGrams == null ? null : Math.max(0, Number(entry.nutrients.fatGrams)),
    logged_at: entry.loggedAt,
  };
}

function toUserFoodServings(food: Food) {
  return food.servings.slice(0, 10).map((s) => ({
    label: s.label.trim().slice(0, 40) || '1 serving',
    grams: s.grams != null && s.grams > 0 ? Number(s.grams) : null,
    calories: Math.max(0, Number(s.nutrients.calories)),
    protein_g: s.nutrients.proteinGrams == null ? null : Math.max(0, Number(s.nutrients.proteinGrams)),
    carbs_g: s.nutrients.carbsGrams == null ? null : Math.max(0, Number(s.nutrients.carbsGrams)),
    fat_g: s.nutrients.fatGrams == null ? null : Math.max(0, Number(s.nutrients.fatGrams)),
  }));
}

export function NutritionStoreProvider({ children }: { children: ReactNode; shouldSeedDemoData?: boolean }) {
  const toast = useToast();
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [personalFoods, setPersonalFoods] = useState<Food[]>([]);
  const [catalogFoods, setCatalogFoods] = useState<Food[]>(() => [...FOOD_CATALOGUE]);
  const [recentFoodIds, setRecentFoodIds] = useState<string[]>([]);
  const lastErrorAtRef = useRef(0);

  const reportSyncError = useCallback(
    (message: string) => {
      const now = Date.now();
      if (now - lastErrorAtRef.current < 8000) return;
      lastErrorAtRef.current = now;
      toast.error(message);
    },
    [toast],
  );

  const refresh = useCallback(async () => {
    const [{ data: catalogData, error: catalogError }, { data: authData }] = await Promise.all([
      db.from('catalog_foods').select(CATALOG_FOOD_COLUMNS).eq('is_published', true).order('name'),
      supabase.auth.getUser(),
    ]);

    if (catalogError) {
      reportSyncError('Could not refresh food catalogue.');
    } else if (Array.isArray(catalogData) && catalogData.length > 0) {
      setCatalogFoods(catalogData.map(toCatalogFood));
    }

    const user = authData.user;
    if (!user) {
      setEntries([]);
      setPersonalFoods([]);
      setRecentFoodIds([]);
      return;
    }

    const [{ data: diaryData, error: diaryError }, { data: userFoodsData, error: userFoodsError }] = await Promise.all([
      db
        .from('diary_entries')
        .select(DIARY_ENTRY_COLUMNS)
        .eq('user_id', user.id)
        .order('logged_at', { ascending: true })
        .limit(500),
      db.from('user_foods').select(USER_FOOD_COLUMNS).eq('user_id', user.id).order('name'),
    ]);

    if (diaryError || userFoodsError) {
      reportSyncError('Could not refresh your nutrition diary.');
    }

    if (!diaryError && Array.isArray(diaryData)) {
      const mapped = diaryData.map(toDiaryEntry);
      setEntries(mapped);
      const recent: string[] = [];
      for (let i = mapped.length - 1; i >= 0 && recent.length < 8; i -= 1) {
        const fid = mapped[i].foodId;
        if (fid && !recent.includes(fid)) recent.push(fid);
      }
      setRecentFoodIds(recent);
    }

    if (!userFoodsError && Array.isArray(userFoodsData)) {
      setPersonalFoods(userFoodsData.map(toPersonalFood));
    }
  }, [reportSyncError]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void refresh();
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) void refresh();
      else {
        setEntries([]);
        setPersonalFoods([]);
        setRecentFoodIds([]);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refresh]);

  const rememberRecentFood = useCallback((foodId: string | null) => {
    if (!foodId) return;
    setRecentFoodIds((current) => [foodId, ...current.filter((id) => id !== foodId)].slice(0, 8));
  }, []);

  const findFood = useCallback(
    (foodId: string) =>
      personalFoods.find((food) => food.id === foodId) ??
      catalogFoods.find((food) => food.id === foodId) ??
      FOOD_CATALOGUE.find((food) => food.id === foodId),
    [personalFoods, catalogFoods],
  );

  const value = useMemo<NutritionStore>(() => {
    const getEntriesForDate = (date: string) =>
      entries
        .filter((entry) => entry.date === date)
        .sort((first, second) => first.loggedAt.localeCompare(second.loggedAt));

    return {
      entries,
      personalFoods,
      catalogFoods,
      recentFoodIds,
      refresh,
      getEntriesForDate,
      getTotalsForDate: (date) => roundNutrients(sumNutrients(getEntriesForDate(date).map((entry) => entry.nutrients))),
      getEntry: (entryId) => entries.find((entry) => entry.id === entryId),
      findFood,
      addEntry: (entry) => {
        const created: DiaryEntry = { ...entry, id: createUuid(), loggedAt: new Date().toISOString() };
        setEntries((current) => [...current, created]);
        rememberRecentFood(entry.foodId);
        void (async () => {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user) return;
          const { error } = await db.from('diary_entries').upsert(toEntryRow(user.id, created));
          if (error) {
            toast.error('Could not log food.');
            void refresh();
          } else {
            toast.success('Meal logged');
          }
        })();
      },
      addEntries: (newEntries) => {
        const loggedAt = new Date().toISOString();
        const created = newEntries.map((entry) => ({ ...entry, id: createUuid(), loggedAt }));
        setEntries((current) => [...current, ...created]);
        void (async () => {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user || created.length === 0) return;
          const { error } = await db.from('diary_entries').upsert(created.map((item) => toEntryRow(user.id, item)));
          if (error) {
            toast.error('Could not log foods.');
            void refresh();
          } else {
            toast.success('Meals logged');
          }
        })();
      },
      updateEntry: (entryId, changes) => {
        let updated: DiaryEntry | undefined;
        setEntries((current) =>
          current.map((entry) => {
            if (entry.id !== entryId) return entry;
            updated = { ...entry, ...changes };
            return updated;
          }),
        );
        void (async () => {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user || !updated) return;
          const { error } = await db.from('diary_entries').upsert(toEntryRow(user.id, updated));
          if (error) {
            toast.error('Could not update entry.');
            void refresh();
          } else {
            toast.success('Entry updated');
          }
        })();
      },
      deleteEntry: (entryId) => {
        setEntries((current) => current.filter((entry) => entry.id !== entryId));
        void (async () => {
          const { error } = await db.from('diary_entries').delete().eq('id', entryId);
          if (error) {
            toast.error('Could not delete entry.');
            void refresh();
          } else {
            toast.success('Entry deleted');
          }
        })();
      },
      savePersonalFood: (food) => {
        const id = asUuid(food.id) ?? createUuid();
        const normalized: Food = { ...food, id, source: 'personal' };
        setPersonalFoods((current) =>
          current.some((existing) => existing.id === id)
            ? current.map((existing) => (existing.id === id ? normalized : existing))
            : [normalized, ...current],
        );
        void (async () => {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user) return;
          const { error } = await db.from('user_foods').upsert({
            id: normalized.id,
            user_id: user.id,
            name: normalized.name.trim(),
            category: normalized.category,
            servings: toUserFoodServings(normalized),
          });
          if (error) {
            toast.error('Could not save food.');
            void refresh();
          } else {
            toast.success('Food saved');
          }
        })();
      },
      deletePersonalFood: (foodId) => {
        setPersonalFoods((current) => current.filter((food) => food.id !== foodId));
        setRecentFoodIds((current) => current.filter((id) => id !== foodId));
        if (asUuid(foodId)) {
          void (async () => {
            const { error } = await db.from('user_foods').delete().eq('id', foodId);
            if (error) {
              toast.error('Could not delete food.');
              void refresh();
            } else {
              toast.success('Food deleted');
            }
          })();
        }
      },
    };
  }, [entries, personalFoods, catalogFoods, recentFoodIds, refresh, findFood, rememberRecentFood, toast]);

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