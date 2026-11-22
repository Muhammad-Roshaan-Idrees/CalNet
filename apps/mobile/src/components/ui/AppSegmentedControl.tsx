import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/use-app-theme';
import { useShake } from '@/hooks/use-shake';
import { haptics } from '@/lib/haptics';
import { motion, radius, spacing } from '@/theme';

import { AppText } from './AppText';

export type SegmentOption<Value extends string> = {
  value: Value;
  label: string;
};

type AppSegmentedControlProps<Value extends string> = {
  options: readonly SegmentOption<Value>[];
  value: Value | undefined;
  onChange: (value: Value) => void;
  /** Read by screen readers as the group name. */
  accessibilityLabel: string;
  error?: string;
};

const GAP = spacing.sm;

/**
 * Pick one of two to four short options. The selection highlight slides to the chosen
 * option, so the change reads as one control moving, not two buttons swapping colours.
 * Use AppChoiceList when options need descriptions.
 */
export function AppSegmentedControl<Value extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  error,
}: AppSegmentedControlProps<Value>) {
  const { colors } = useAppTheme();
  const shakeStyle = useShake(Boolean(error));
  const [rowWidth, setRowWidth] = useState(0);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const segmentWidth = rowWidth > 0 ? (rowWidth - GAP * (options.length - 1)) / options.length : 0;

  const highlightX = useSharedValue(0);
  const highlightOpacity = useSharedValue(0);

  useEffect(() => {
    if (segmentWidth === 0) return;
    const targetX = Math.max(selectedIndex, 0) * (segmentWidth + GAP);
    if (selectedIndex < 0) {
      highlightOpacity.set(withTiming(0, { duration: motion.duration.feedback }));
      return;
    }
    // First selection appears in place; later ones slide from the previous option.
    if (highlightOpacity.get() === 0) {
      highlightX.set(targetX);
      highlightOpacity.set(withTiming(1, { duration: motion.duration.feedback }));
    } else {
      highlightX.set(withTiming(targetX, { duration: motion.duration.state, easing: motion.easeOut }));
    }
  }, [selectedIndex, segmentWidth, highlightOpacity, highlightX]);

  const highlightStyle = useAnimatedStyle(() => ({
    opacity: highlightOpacity.value,
    transform: [{ translateX: highlightX.value }],
  }));

  const handleLayout = (event: LayoutChangeEvent) => setRowWidth(event.nativeEvent.layout.width);

  const handleSelect = (nextValue: Value) => {
    if (nextValue === value) return;
    haptics.selection();
    onChange(nextValue);
  };

  return (
    <View style={styles.container}>
      <Animated.View style={shakeStyle} onLayout={handleLayout}>
        {/* Layer 1: each option's resting surface and outline. */}
        <View style={[styles.row, StyleSheet.absoluteFill]} aria-hidden>
          {options.map((option) => (
            <View
              key={option.value}
              style={[
                styles.segment,
                {
                  backgroundColor: colors.surface,
                  borderColor: error ? colors.danger : colors.borderStrong,
                },
              ]}
            />
          ))}
        </View>

        {/* Layer 2: the selection highlight that slides between options. */}
        {segmentWidth > 0 && (
          <Animated.View
            aria-hidden
            style={[
              styles.highlight,
              { width: segmentWidth, backgroundColor: colors.primary },
              highlightStyle,
            ]}
          />
        )}

        {/* Layer 3: labels and touch targets. */}
        <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <Pressable
                key={option.value}
                onPress={() => handleSelect(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                style={({ pressed }) => [
                  styles.segment,
                  styles.segmentPressable,
                  { transform: [{ scale: pressed ? 0.97 : 1 }] },
                ]}
              >
                <AppText
                  variant="sm"
                  weight="semibold"
                  align="center"
                  color={isSelected ? colors.onPrimary : colors.text}
                  numberOfLines={2}
                >
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      {error && (
        <AppText variant="xs" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: GAP,
  },
  segment: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  segmentPressable: {
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  highlight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.lg,
  },
});
