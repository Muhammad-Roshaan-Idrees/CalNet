import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

type FormSectionProps = {
  /** Position in the form, so people can see how much is left. */
  number: number;
  title: string;
  description: string;
  children: ReactNode;
};

export function FormSection({ number, title, description, children }: FormSectionProps) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: colors.primary }]} aria-hidden>
          <AppText variant="sm" weight="bold" color={colors.onPrimary}>
            {number}
          </AppText>
        </View>
        <View style={styles.headerText}>
          <AppText variant="lg" weight="bold" accessibilityRole="header">
            {title}
          </AppText>
          <AppText variant="sm" color={colors.muted}>
            {description}
          </AppText>
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
});
