import { Stack } from 'expo-router';

import { useSession } from '@/features/auth/providers/session-provider';
import { NutritionStoreProvider } from '@/features/nutrition/providers/nutrition-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY } from '@/theme';

export const unstable_settings = { anchor: '(tabs)' };

/** Signed-in area: the tab bar plus detail screens pushed over it (tab bar hidden there). */
export default function AppLayout() {
  const { colors } = useAppTheme();
  const { account } = useSession();

  return (
    // Keyed by user so a different account never sees the previous user's in-memory data.
<<<<<<< Updated upstream
    <NutritionStoreProvider key={account?.id} shouldSeedDemoData={false}>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.textPrimary, fontFamily: FONT_FAMILY.displayBold },
          headerStyle: { backgroundColor: colors.background },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="security" options={{ title: 'Password & security' }} />
        <Stack.Screen name="account/details" options={{ title: 'Personal details' }} />
        <Stack.Screen name="account/body" options={{ title: 'Body & goals' }} />
        <Stack.Screen name="account/preferences" options={{ title: 'Preferences' }} />
        <Stack.Screen name="account/delete" options={{ title: 'Delete account' }} />
      </Stack>
=======
    <NutritionStoreProvider key={account?.id} shouldSeedDemoData={SHOW_PROTOTYPE_DATA}>
      <NotificationsProvider>
        <MealPlanProvider>
          <FitnessPrototypeProvider>
            <Stack
              screenOptions={{
                headerShadowVisible: false,
                headerBackButtonDisplayMode: 'minimal',
                headerTintColor: colors.primary,
                headerTitleStyle: { color: colors.textPrimary, fontFamily: FONT_FAMILY.displayBold },
                headerStyle: { backgroundColor: colors.background },
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="security" options={{ title: 'Password & security' }} />
              <Stack.Screen name="account/details" options={{ title: 'Personal details' }} />
              <Stack.Screen name="account/body" options={{ title: 'Body & goals' }} />
              <Stack.Screen name="account/preferences" options={{ title: 'Preferences' }} />
              <Stack.Screen name="account/delete" options={{ title: 'Delete account' }} />
              <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
              <Stack.Screen name="nutrition/my-foods" options={{ title: 'My foods' }} />
              <Stack.Screen name="nutrition/food-form" options={{ title: 'New food' }} />
              <Stack.Screen name="nutrition/food/[id]" options={{ title: 'Food details' }} />
              <Stack.Screen name="nutrition/goals" options={{ title: 'Goals & history' }} />
              <Stack.Screen name="nutrition/meal-plan" options={{ title: 'Meal plan' }} />
              <Stack.Screen name="fitness/plan" options={{ title: 'Workout plan' }} />
              <Stack.Screen name="fitness/schedule" options={{ title: 'Schedule' }} />
              <Stack.Screen name="fitness/history" options={{ title: 'Workout history' }} />
              <Stack.Screen name="fitness/goals" options={{ title: 'Fitness goals' }} />
              <Stack.Screen name="fitness/progress" options={{ title: 'Progress' }} />
              <Stack.Screen name="fitness/exercises" options={{ title: 'Exercise library' }} />
              <Stack.Screen name="fitness/questionnaire" options={{ title: 'Training questionnaire' }} />
              <Stack.Screen name="account/weight" options={{ title: 'Weight history' }} />
              <Stack.Screen name="account/email" options={{ title: 'Change email' }} />
              <Stack.Screen name="account/expert" options={{ title: 'Become an expert' }} />
              <Stack.Screen name="account/help" options={{ title: 'Help & feedback' }} />
            </Stack>
            <WorkoutSheet />
            <WorkoutSummarySheet />
          </FitnessPrototypeProvider>
        </MealPlanProvider>
      </NotificationsProvider>
>>>>>>> Stashed changes
    </NutritionStoreProvider>
  );
}
