import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { AppIcon, ICON_SIZE, type IconName } from './AppIcon';
import { AppText } from './AppText';

type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'destructive';
type ButtonSize = 'large' | 'medium';

type AppButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  isLoading?: boolean;
  isDisabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'large',
  icon,
  isLoading = false,
  isDisabled = false,
  accessibilityHint,
  style,
}: AppButtonProps) {
  const { colors } = useAppTheme();
  const isInactive = isDisabled || isLoading;

  const palette: Record<ButtonVariant, { background: string; pressed: string; foreground: string; border: string }> = {
    primary: { background: colors.primary, pressed: colors.primaryPressed, foreground: colors.onPrimary, border: 'transparent' },
    secondary: { background: colors.surface, pressed: colors.surfaceMuted, foreground: colors.textPrimary, border: colors.borderStrong },
    tonal: { background: colors.primarySoft, pressed: colors.border, foreground: colors.onPrimarySoft, border: 'transparent' },
    destructive: { background: colors.dangerSoft, pressed: colors.border, foreground: colors.danger, border: 'transparent' },
  };
  const { background, pressed, foreground, border } = palette[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isInactive, busy: isLoading }}
      style={({ pressed: isPressed }) => [
        styles.base,
        size === 'large' ? styles.large : styles.medium,
        {
          backgroundColor: isPressed ? pressed : background,
          borderColor: border,
          opacity: isDisabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <View style={styles.content}>
          {icon ? <AppIcon name={icon} size={ICON_SIZE.medium} color={foreground} /> : null}
          <AppText variant="bodyStrong" style={{ color: foreground }} numberOfLines={1}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
  },
  large: { minHeight: TOUCH_TARGET.primary },
  medium: { minHeight: TOUCH_TARGET.minimum },
  content: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
});
