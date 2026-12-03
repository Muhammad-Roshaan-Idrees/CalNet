import { Stack } from 'expo-router';

import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';
import { useSession } from '@/features/auth/providers/session-provider';
import { WorkoutSheet } from '@/features/fitness/components/WorkoutSheet';
import { FitnessPrototypeProvider } from '@/features/fitness/providers/fitness-prototype-provider';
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
    <NutritionStoreProvider key={account?.id} shouldSeedDemoData={SHOW_PROTOTYPE_DATA}>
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
        </Stack>
        <WorkoutSheet />
      </FitnessPrototypeProvider>
    </NutritionStoreProvider>
  );
}
