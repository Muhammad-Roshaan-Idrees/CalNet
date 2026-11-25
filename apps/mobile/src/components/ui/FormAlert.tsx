import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

import { AppIcon, ICON_SIZE } from './AppIcon';
import { AppText } from './AppText';

type FormAlertProps = {
  message: string;
  tone?: 'error' | 'info' | 'success';
};

/** Form-level message (server errors, confirmations). Field errors sit under their field. */
export function FormAlert({ message, tone = 'error' }: FormAlertProps) {
  const { colors } = useAppTheme();
  const palette = {
    error: { background: colors.dangerSoft, foreground: colors.danger, icon: 'error' as const },
    info: { background: colors.surfaceMuted, foreground: colors.textSecondary, icon: 'info' as const },
    success: { background: colors.primarySoft, foreground: colors.onPrimarySoft, icon: 'checkCircle' as const },
  }[tone];

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={[styles.container, { backgroundColor: palette.background }]}
    >
      <AppIcon name={palette.icon} size={ICON_SIZE.medium} color={palette.foreground} />
      <AppText variant="footnote" style={[styles.text, { color: palette.foreground }]}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: 'flex-start',
  },
  text: { flex: 1, fontFamily: FONT_FAMILY.bodyMedium },
});
