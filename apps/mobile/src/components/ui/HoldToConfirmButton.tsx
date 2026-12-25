import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { AppIcon, ICON_SIZE, type IconName } from './AppIcon';
import { AppText } from './AppText';

type HoldToConfirmButtonProps = {
  label: string;
  holdingLabel?: string;
  disabledHint?: string;
  onConfirm: () => void;
  holdDurationMs?: number;
  icon?: IconName;
  isLoading?: boolean;
  isDisabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

/** Requires pressing and holding until the fill bar completes before triggering `onConfirm`. */
export function HoldToConfirmButton({
  label,
  holdingLabel = 'Keep holding to confirm…',
  disabledHint,
  onConfirm,
  holdDurationMs = 1200,
  icon,
  isLoading = false,
  isDisabled = false,
  accessibilityHint = 'Press and hold to confirm',
  style,
}: HoldToConfirmButtonProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const isInactive = isDisabled || isLoading;
  const progress = useSharedValue(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);
  const [isHolding, setHolding] = useState(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const handlePressIn = () => {
    if (isInactive) return;
    completedRef.current = false;
    clearTimer();
    setHolding(true);

    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }

    // Progress fill is functional feedback showing hold time left, so it stays active even with reduced motion.
    progress.value = withTiming(1, { duration: holdDurationMs, easing: Easing.linear });
    timerRef.current = setTimeout(() => {
      completedRef.current = true;
      timerRef.current = null;
      setHolding(false);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      }
      onConfirm();
    }, holdDurationMs);
  };

  const handlePressOut = () => {
    clearTimer();
    setHolding(false);
    cancelAnimation(progress);
    progress.value = reducedMotion
      ? 0
      : withTiming(0, { duration: completedRef.current ? 180 : 140, easing: Easing.out(Easing.ease) });
  };

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }));

  const sublabel = isLoading
    ? null
    : isHolding
      ? holdingLabel
      : isDisabled
        ? disabledHint ?? null
        : null;

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isInactive, busy: isLoading }}
      style={[
        styles.base,
        {
          backgroundColor: colors.dangerSoft,
          borderColor: colors.danger,
          opacity: isDisabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.fill,
          { backgroundColor: colors.danger },
          fillStyle,
        ]}
      />
      <View style={styles.content}>
        {isLoading ? (
          <ActivityIndicator color={colors.danger} />
        ) : (
          <>
            {icon ? <AppIcon name={icon} size={ICON_SIZE.medium} color={colors.danger} /> : null}
            <AppText variant="bodyStrong" style={{ color: colors.danger }} numberOfLines={1}>
              {label}
            </AppText>
          </>
        )}
      </View>
      {sublabel ? (
        <View pointerEvents="none" style={styles.hintRow}>
          <AppText variant="caption" style={{ color: colors.danger, opacity: 0.85 }}>
            {sublabel}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH_TARGET.primary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.22,
    transformOrigin: 'left',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  hintRow: {
    marginTop: 2,
  },
});