import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type IconName } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { EASING, FONT_FAMILY, RADIUS, SPACING, TAB_BAR_HEIGHT } from '@/theme';

import { computeTabLayout, pillFrame, tabExpansion } from '../lib/tab-layout';

/** Icon and label for each tab route (file name in app/(app)/(tabs)). */
const TAB_META: Record<string, { icon: IconName; label: string }> = {
  index: { icon: 'home', label: 'Home' },
  nutrition: { icon: 'nutrition', label: 'Nutrition' },
  fitness: { icon: 'exercise', label: 'Fitness' },
  profile: { icon: 'person', label: 'Profile' },
};

const SLOT = 52;
const ICON_SIZE = 22;
const LABEL_GAP = 8;
const BAR_PADDING = 6;
const ITEM_HEIGHT = TAB_BAR_HEIGHT - BAR_PADDING * 2;
const SLIDE = { duration: 420, easing: Easing.bezier(...EASING.emphasized) } as const;

/**
 * A floating pill bar. One pill slides from the old tab to the new one while the old
 * tab's label folds away and the new one's unfolds, all driven by a single position value.
 */
export function PillTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();
  const position = useSharedValue(state.index);
  const [rowWidth, setRowWidth] = useState(0);
  const [labelWidths, setLabelWidths] = useState<number[]>(() => state.routes.map(() => 0));

  useEffect(() => {
    position.set(isReducedMotion ? state.index : withTiming(state.index, SLIDE));
  }, [state.index, isReducedMotion, position]);

  const palette = {
    bar: isDark ? colors.surface : colors.surfaceRaised,
    pill: isDark ? colors.primary : colors.surface,
    active: isDark ? colors.onPrimary : colors.textPrimary,
    inactive: colors.textSecondary,
  };

  // Extra width each tab gains when selected; plain numbers, captured by the worklets below.
  const expandBy = labelWidths.map((width) => (width > 0 ? width + LABEL_GAP : 0));

  const pillStyle = useAnimatedStyle(() => {
    const frame = pillFrame(computeTabLayout(position.get(), SLOT, expandBy, rowWidth), position.get());
    return { transform: [{ translateX: frame.left }], width: frame.width };
  });

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, SPACING.md) }]}>
      <View style={[styles.bar, { backgroundColor: palette.bar, borderColor: colors.border }]} accessibilityRole="tablist">
        <View style={styles.row} onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}>
          {rowWidth > 0 ? (
            <Animated.View pointerEvents="none" style={[styles.pill, { backgroundColor: palette.pill }, pillStyle]} />
          ) : null}
          {state.routes.map((route, index) => {
            const meta = TAB_META[route.name] ?? { icon: 'home', label: route.name };
            const isFocused = state.index === index;
            return (
              <TabItem
                key={route.key}
                index={index}
                position={position}
                icon={meta.icon}
                label={meta.label}
                expandBy={expandBy[index]}
                isFocused={isFocused}
                activeColor={palette.active}
                inactiveColor={palette.inactive}
                accessibilityLabel={descriptors[route.key]?.options?.tabBarAccessibilityLabel ?? meta.label}
                onMeasureLabel={(width) =>
                  setLabelWidths((current) =>
                    current[index] === width ? current : current.map((value, at) => (at === index ? width : value)),
                  )
                }
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!isFocused && !event.defaultPrevented) {
                    if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
                    navigateToTab(route.key);
                  }
                }}
                onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

type TabItemProps = {
  index: number;
  position: SharedValue<number>;
  icon: IconName;
  label: string;
  expandBy: number;
  isFocused: boolean;
  activeColor: string;
  inactiveColor: string;
  accessibilityLabel: string;
  onMeasureLabel: (width: number) => void;
  onPress: () => void;
  onLongPress: () => void;
};

function TabItem({
  index,
  position,
  icon,
  label,
  expandBy,
  isFocused,
  activeColor,
  inactiveColor,
  accessibilityLabel,
  onMeasureLabel,
  onPress,
  onLongPress,
}: TabItemProps) {
  const itemStyle = useAnimatedStyle(() => ({ width: SLOT + tabExpansion(position.get(), index) * expandBy }));
  const labelStyle = useAnimatedStyle(() => {
    const expansion = tabExpansion(position.get(), index);
    return {
      opacity: interpolate(expansion, [0.45, 1], [0, 1], 'clamp'),
      transform: [{ translateX: interpolate(expansion, [0, 1], [-8, 0]) }],
    };
  });

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
    >
      <Animated.View style={[styles.item, itemStyle]}>
        <AppIcon name={icon} size={ICON_SIZE} color={isFocused ? activeColor : inactiveColor} />
        <Animated.Text
          style={[styles.label, { color: activeColor }, labelStyle]}
          numberOfLines={1}
          importantForAccessibility="no"
        >
          {label}
        </Animated.Text>
        {/* Invisible copy that measures the label once, so the bar knows how wide each tab grows. */}
        <Text
          style={[styles.label, styles.measure]}
          onLayout={(event) => onMeasureLabel(Math.ceil(event.nativeEvent.layout.width))}
          aria-hidden
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: SPACING.lg },
  bar: {
    height: TAB_BAR_HEIGHT,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    padding: BAR_PADDING,
    boxShadow: '0px 10px 30px rgba(6, 24, 28, 0.14)',
  },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: ITEM_HEIGHT,
    borderRadius: RADIUS.pill,
    boxShadow: '0px 4px 14px rgba(6, 24, 28, 0.12)',
  },
  item: {
    height: ITEM_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: (SLOT - ICON_SIZE) / 2,
    gap: LABEL_GAP,
    overflow: 'hidden',
  },
  label: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 15, lineHeight: 20 },
  measure: { position: 'absolute', opacity: 0, left: -1000 },
});
