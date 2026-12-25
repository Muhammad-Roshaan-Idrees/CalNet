import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

import { AppIcon, ICON_SIZE } from './AppIcon';
import { AppText } from './AppText';

type FormAlertProps = {
  message: string;
  tone?: 'error' | 'info' | 'success';
  autoDismissMs?: number;
};

/** Form-level message (server errors, confirmations). Tap to dismiss; success clears automatically. */
export function FormAlert({ message, tone = 'error', autoDismissMs }: FormAlertProps) {
  const { colors } = useAppTheme();
  const [dismissedMessage, setDismissedMessage] = useState<string | null>(null);
  const effectiveDismissMs = autoDismissMs ?? (tone === 'success' ? 4000 : undefined);

  useEffect(() => {
    if (!effectiveDismissMs) return undefined;
    const timer = setTimeout(() => {
      setDismissedMessage(message);
    }, effectiveDismissMs);
    return () => clearTimeout(timer);
  }, [effectiveDismissMs, message]);

  if (dismissedMessage === message) return null;

  const palette = {
    error: { background: colors.dangerSoft, foreground: colors.danger, icon: 'error' as const },
    info: { background: colors.surfaceMuted, foreground: colors.textSecondary, icon: 'info' as const },
    success: { background: colors.primarySoft, foreground: colors.onPrimarySoft, icon: 'checkCircle' as const },
  }[tone];

  return (
    <Animated.View entering={FadeInDown.duration(180)} exiting={FadeOutUp.duration(140)}>
      <Pressable
        onPress={() => setDismissedMessage(message)}
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        accessibilityHint="Tap to dismiss"
        style={[styles.container, { backgroundColor: palette.background }]}
      >
        <AppIcon name={palette.icon} size={ICON_SIZE.medium} color={palette.foreground} />
        <AppText variant="footnote" style={[styles.text, { color: palette.foreground }]}>
          {message}
        </AppText>
      </Pressable>
    </Animated.View>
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