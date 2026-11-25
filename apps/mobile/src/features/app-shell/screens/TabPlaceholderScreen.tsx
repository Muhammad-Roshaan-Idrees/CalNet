import { StyleSheet, View } from 'react-native';

import { AppButton, AppText, EmptyState, Screen } from '@/components/ui';
import type { IconName } from '@/components/ui';
import { useSession } from '@/features/auth/providers/session-provider';
import { SPACING } from '@/theme';

type TabPlaceholderScreenProps = {
  title: string;
  icon: IconName;
  message: string;
  /** Adds Sign Out so testers can leave the signed-in area (Profile tab). */
  hasSignOut?: boolean;
};

/**
 * Temporary tab root until the real screen is designed and approved. Keeps every tab
 * route resolvable so a signed-in user never lands on "Unmatched Route".
 */
export function TabPlaceholderScreen({ title, icon, message, hasSignOut = false }: TabPlaceholderScreenProps) {
  const { signOut } = useSession();

  return (
    <Screen isTabRoot>
      <AppText variant="largeTitle" accessibilityRole="header">
        {title}
      </AppText>
      <View style={styles.body}>
        <EmptyState icon={icon} title="Coming soon" message={message} />
        {hasSignOut ? <AppButton label="Sign Out" variant="secondary" icon="logout" onPress={() => void signOut()} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, justifyContent: 'center', gap: SPACING.xl },
});
