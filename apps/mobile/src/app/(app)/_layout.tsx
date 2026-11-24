import { Stack } from 'expo-router';

import { useSession } from '@/features/auth/session-context';
import { DEMO_ACCOUNT } from '@/features/auth/mock-users';
import { NutritionStoreProvider } from '@/features/nutrition/nutrition-store';
import { useAppTheme } from '@/hooks/use-app-theme';

export const unstable_settings = { anchor: '(tabs)' };

/** Signed-in area: the tab bar plus detail screens pushed over it (tab bar hidden there). */
export default function AppLayout() {
  const { colors } = useAppTheme();
  const { user } = useSession();
  const shouldSeedDemoData = user?.email === DEMO_ACCOUNT.email;

  return (
    <NutritionStoreProvider key={user?.id} shouldSeedDemoData={shouldSeedDemoData}>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.textPrimary },
          headerStyle: { backgroundColor: colors.background },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </NutritionStoreProvider>
  );
}
