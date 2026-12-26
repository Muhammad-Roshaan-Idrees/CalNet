import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useToast } from '@/components/ui';
import { supabase } from '@/lib/supabase/client';
import { createUuid } from '@/lib/uuid';

import type { MealType } from '../nutrition-types';
import { useNutritionStore, type NewDiaryEntry } from './nutrition-provider';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const asUuid = (id: string | null | undefined) => (id && UUID_RE.test(id) ? id : null);

export type PlannedItem = NewDiaryEntry & { id: string };

type MealPlanStore = {
  getPlan: (date: string) => PlannedItem[];
  plannedDates: ReadonlySet<string>;
  isAddedToDiary: (date: string) => boolean;
  addItem: (item: NewDiaryEntry) => void;
  removeItem: (date: string, id: string) => void;
  copyPlan: (from: string, to: string) => void;
  markAddedToDiary: (date: string) => void;
};

const MealPlanContext = createContext<MealPlanStore | null>(null);

function toPlannedItem(row: any): PlannedItem {
  return {
    id: row.id,
    date: row.plan_date,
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
    source: row.user_food_id ? 'personal' : 'catalogue',
  };
}

export function MealPlanProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const { refresh: refreshDiary } = useNutritionStore();
  const [items, setItems] = useState<PlannedItem[]>([]);
  const [addedDates, setAddedDates] = useState<ReadonlySet<string>>(new Set());

  const loadPlans = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session?.user ?? null;
    if (!user) {
      setItems([]);
      setAddedDates(new Set());
      return;
    }

    const [{ data: planItems }, { data: planDays }] = await Promise.all([
      supabase.from('meal_plan_items').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
      supabase.from('meal_plan_days').select('plan_date, added_to_diary_at').eq('user_id', user.id),
    ]);

    if (Array.isArray(planItems)) setItems(planItems.map(toPlannedItem));
    if (Array.isArray(planDays)) {
      const done = new Set<string>();
      for (const row of planDays) {
        if (row.added_to_diary_at) done.add(row.plan_date);
      }
      setAddedDates(done);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadPlans();
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) void loadPlans();
      else {
        setItems([]);
        setAddedDates(new Set());
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadPlans]);

  const value = useMemo<MealPlanStore>(
    () => ({
      getPlan: (date) => items.filter((item) => item.date === date),
      plannedDates: new Set(items.map((item) => item.date)),
      isAddedToDiary: (date) => addedDates.has(date),
      addItem: (item) => {
        const created: PlannedItem = { ...item, id: createUuid() };
        setItems((current) => [...current, created]);
        void (async () => {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          const user = session?.user ?? null;
          if (!user) return;
          const uuidFood = asUuid(item.foodId);
          const { error } = await supabase.from('meal_plan_items').insert({
            id: created.id,
            user_id: user.id,
            plan_date: item.date,
            meal: item.meal,
            catalog_food_id: item.source === 'catalogue' ? uuidFood : null,
            user_food_id: item.source === 'personal' ? uuidFood : null,
            food_name: item.foodName.slice(0, 120),
            serving_label: item.servingLabel.slice(0, 60),
            quantity: Math.min(100, Math.max(0.01, Number(item.quantity))),
            calories: Math.max(0, Number(item.nutrients.calories)),
            protein_g: item.nutrients.proteinGrams == null ? null : Math.max(0, Number(item.nutrients.proteinGrams)),
            carbs_g: item.nutrients.carbsGrams == null ? null : Math.max(0, Number(item.nutrients.carbsGrams)),
            fat_g: item.nutrients.fatGrams == null ? null : Math.max(0, Number(item.nutrients.fatGrams)),
          });
          if (error) {
            toast.error('Could not save meal plan item.');
            void loadPlans();
          } else {
            toast.success('Added to meal plan');
          }
        })();
      },
      removeItem: (date, id) => {
        setItems((current) => current.filter((item) => !(item.date === date && item.id === id)));
        void (async () => {
          const { error } = await supabase.from('meal_plan_items').delete().eq('id', id);
          if (error) {
            toast.error('Could not remove meal plan item.');
            void loadPlans();
          } else {
            toast.success('Removed from meal plan');
          }
        })();
      },
      copyPlan: (from, to) => {
        setItems((current) => [
          ...current.filter((item) => item.date !== to),
          ...current.filter((item) => item.date === from).map((item) => ({ ...item, id: createUuid(), date: to })),
        ]);
        void (async () => {
          const { error } = await supabase.rpc('copy_meal_plan', { p_from: from, p_to: to });
          if (error) {
            toast.error('Could not copy meal plan.');
          } else {
            toast.success('Meal plan copied');
          }
          await loadPlans();
        })();
      },
      markAddedToDiary: (date) => {
        setAddedDates((current) => new Set(current).add(date));
        void (async () => {
          const { error } = await supabase.rpc('add_meal_plan_to_diary', { p_date: date });
          if (error) {
            toast.error('Could not add meal plan to diary.');
            await loadPlans();
            return;
          }
          toast.success('Added meal plan to diary');
          await Promise.all([loadPlans(), refreshDiary()]);
        })();
      },
    }),
    [items, addedDates, loadPlans, refreshDiary, toast],
  );

  return <MealPlanContext value={value}>{children}</MealPlanContext>;
}

export function useMealPlans(): MealPlanStore {
  const value = use(MealPlanContext);
  if (!value) throw new Error('useMealPlans must be used inside <MealPlanProvider>.');
  return value;
}