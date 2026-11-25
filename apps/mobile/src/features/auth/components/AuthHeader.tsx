import { StyleSheet, View } from 'react-native';

import { AppIcon, AppText, OfflineNotice, Reveal, type IconName } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

type AuthHeaderProps = {
  title: string;
  subtitle?: string;
  /** Optional symbol above the title, for single-purpose screens (code, reset). */
  icon?: IconName;
};

/** Title block shared by every auth screen, with an offline pill when there is no connection. */
export function AuthHeader({ title, subtitle, icon }: AuthHeaderProps) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.container}>
      <OfflineNotice />
      {icon ? (
        <Reveal order={0}>
          <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
            <AppIcon name={icon} size={24} color={colors.onPrimarySoft} />
          </View>
        </Reveal>
      ) : null}
      <Reveal order={1} style={styles.text}>
        <AppText variant="largeTitle" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="body" tone="secondary">
            {subtitle}
          </AppText>
        ) : null}
      </Reveal>
    </View>
  );
}

const BADGE_SIZE = 56;

const styles = StyleSheet.create({
  container: { gap: SPACING.lg },
  text: { gap: SPACING.sm },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: RADIUS.lg + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
