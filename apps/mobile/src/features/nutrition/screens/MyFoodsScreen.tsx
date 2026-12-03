import { useRouter } from 'expo-router';

import { AppButton, AppCard, EmptyState, ListRow, Reveal, Screen } from '@/components/ui';

import { FOOD_CATEGORY_LABELS } from '../nutrition-types';
import { useNutritionStore } from '../providers/nutrition-provider';

/** Foods you created yourself: home recipes and packets the catalogue doesn't have. */
export function MyFoodsScreen() {
  const router = useRouter();
  const { personalFoods } = useNutritionStore();
  const create = () => router.push('/nutrition/food-form');

  return (
    <Screen hasNativeHeader footer={personalFoods.length > 0 ? <AppButton label="New food" icon="add" onPress={create} /> : undefined}>
      {personalFoods.length === 0 ? (
        <EmptyState
          icon="nutrition"
          title="No foods of your own yet"
          message="Add a family recipe or a packet from the shop, and it shows up in search next to the catalogue."
          actionLabel="Create a food"
          onActionPress={create}
        />
      ) : (
        <Reveal>
          <AppCard isList>
            {personalFoods.map((food) => (
              <ListRow
                key={food.id}
                title={food.name}
                subtitle={`${FOOD_CATEGORY_LABELS[food.category]}, ${food.servings[0].label}`}
                trailingText={`${food.servings[0].nutrients.calories} kcal`}
                onPress={() => router.push({ pathname: '/nutrition/food/[id]', params: { id: food.id } })}
              />
            ))}
          </AppCard>
        </Reveal>
      )}
    </Screen>
  );
}
