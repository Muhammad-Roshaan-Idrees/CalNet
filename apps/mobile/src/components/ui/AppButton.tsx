import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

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
  isSuccess?: boolean;
  successLabel?: string;
  isDisabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

const PRESS_SPRING = { damping: 18, stiffness: 320, mass: 0.7 };

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'large',
  icon,
  isLoading = false,
  isSuccess = false,
  successLabel,
  isDisabled = false,
  accessibilityHint,
  style,
}: AppButtonProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const isInactive = isDisabled || isLoading || isSuccess;
  const [isPressed, setPressed] = useState(false);
  const scale = useSharedValue(1);

  useEffect(() => {
    const nextScale = isPressed && !isInactive && !reducedMotion ? 0.97 : 1;
    scale.value = reducedMotion ? nextScale : withSpring(nextScale, PRESS_SPRING);
  }, [isInactive, isPressed, reducedMotion, scale]);

  useEffect(() => {
    if (isSuccess && Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
  }, [isSuccess]);

  const palette: Record<ButtonVariant, { background: string; pressed: string; foreground: string; border: string }> = {
    primary: { background: colors.primary, pressed: colors.primaryPressed, foreground: colors.onPrimary, border: 'transparent' },
    secondary: { background: colors.surface, pressed: colors.surfaceMuted, foreground: colors.textPrimary, border: colors.borderStrong },
    tonal: { background: colors.primarySoft, pressed: colors.border, foreground: colors.onPrimarySoft, border: 'transparent' },
    destructive: { background: colors.dangerSoft, pressed: colors.border, foreground: colors.danger, border: 'transparent' },
  };
  const { background, pressed, foreground, border } = palette[variant];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    if (isInactive) return;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    onPress();
  };

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        disabled={isInactive}
        accessibilityRole="button"
        accessibilityLabel={isSuccess && successLabel ? successLabel : label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: isInactive, busy: isLoading }}
        style={[
          styles.base,
          size === 'large' ? styles.large : styles.medium,
          {
            backgroundColor: isPressed && !isInactive ? pressed : background,
            borderColor: border,
            opacity: isDisabled ? 0.45 : 1,
          },
        ]}
      >
        {isLoading ? (
          <Animated.View
            key="loading"
            entering={reducedMotion ? undefined : FadeIn.duration(140)}
            exiting={reducedMotion ? undefined : FadeOut.duration(100)}
            style={styles.content}
          >
            <ActivityIndicator color={foreground} />
          </Animated.View>
        ) : isSuccess ? (
          <Animated.View
            key="success"
            entering={reducedMotion ? undefined : FadeIn.duration(160)}
            exiting={reducedMotion ? undefined : FadeOut.duration(100)}
            style={styles.content}
          >
            <AppIcon name="check" size={ICON_SIZE.medium} color={foreground} />
            {successLabel ? (
              <AppText variant="bodyStrong" style={{ color: foreground }} numberOfLines={1}>
                {successLabel}
              </AppText>
            ) : null}
          </Animated.View>
        ) : (
          <Animated.View
            key="label"
            entering={reducedMotion ? undefined : FadeIn.duration(140)}
            exiting={reducedMotion ? undefined : FadeOut.duration(100)}
            style={styles.content}
          >
            {icon ? <AppIcon name={icon} size={ICON_SIZE.medium} color={foreground} /> : null}
            <AppText variant="bodyStrong" style={{ color: foreground }} numberOfLines={1}>
              {label}
            </AppText>
          </Animated.View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    overflow: 'hidden',
  },
  large: { minHeight: TOUCH_TARGET.primary },
  medium: { minHeight: TOUCH_TARGET.minimum },
  content: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
});