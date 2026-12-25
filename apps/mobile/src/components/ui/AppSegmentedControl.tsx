import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { AppText } from './AppText';

type SegmentOption<Value extends string> = { value: Value; label: string };

type AppSegmentedControlProps<Value extends string> = {
  options: readonly SegmentOption<Value>[];
  selectedValue: Value | undefined;
  onChange: (value: Value) => void;
  accessibilityLabel: string;
};

const TRACK_PADDING = SPACING.xs;
const SPRING_CONFIG = { damping: 22, stiffness: 260, mass: 0.85 };

/** Two to four mutually exclusive choices with a gliding active pill (Hick's law: all visible at once). */
export function AppSegmentedControl<Value extends string>({
  options,
  selectedValue,
  onChange,
  accessibilityLabel,
}: AppSegmentedControlProps<Value>) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const selectedIndex = options.findIndex((option) => option.value === selectedValue);
  const innerWidth = Math.max(0, trackWidth - TRACK_PADDING * 2);
  const segmentWidth = options.length > 0 ? innerWidth / options.length : 0;

  const translateX = useSharedValue(0);
  const hasPositioned = useSharedValue(false);

  useEffect(() => {
    if (segmentWidth <= 0 || selectedIndex < 0) return;
    const targetX = selectedIndex * segmentWidth;

    if (!hasPositioned.value || reducedMotion) {
      translateX.value = targetX;
      hasPositioned.value = true;
    } else {
      translateX.value = withSpring(targetX, SPRING_CONFIG);
    }
  }, [hasPositioned, reducedMotion, segmentWidth, selectedIndex, translateX]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth !== trackWidth) {
      setTrackWidth(nextWidth);
    }
  };

  const handleSelect = (value: Value) => {
    if (value === selectedValue) return;
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => undefined);
    }
    onChange(value);
  };

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View
      onLayout={handleLayout}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: colors.surfaceMuted }]}
    >
      {selectedIndex >= 0 && segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pill,
            {
              width: segmentWidth,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            pillStyle,
          ]}
        />
      ) : null}

      {options.map((option) => {
        const isSelected = option.value === selectedValue;
        return (
          <Pressable
            key={option.value}
            onPress={() => handleSelect(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            style={styles.segment}
          >
            <AppText variant="footnoteStrong" tone={isSelected ? 'primary' : 'secondary'} numberOfLines={1}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    position: 'relative',
    borderRadius: RADIUS.md,
    padding: TRACK_PADDING,
  },
  pill: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  segment: {
    flex: 1,
    minHeight: TOUCH_TARGET.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    zIndex: 1,
  },
});