import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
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
const TRANSITION = { duration: 340, easing: Easing.bezier(...EASING.emphasized) } as const;

/**
 * A floating pill bar: the selected tab widens into a pill showing its label, the others
 * stay as icons. The width and colour change animate together when switching tabs.
 */
export function PillTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const palette = {
    bar: isDark ? colors.surface : colors.surfaceRaised,
    pill: isDark ? colors.primary : colors.surface,
    active: isDark ? colors.onPrimary : colors.textPrimary,
    inactive: colors.textSecondary,
  };

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, SPACING.md) }]}>
      <View
        style={[styles.bar, { backgroundColor: palette.bar, borderColor: colors.border }]}
        accessibilityRole="tablist"
      >
        {state.routes.map((route, index) => {
          const meta = TAB_META[route.name] ?? { icon: 'home', label: route.name };
          const isFocused = state.index === index;
          const options = descriptors[route.key]?.options;
          return (
            <TabItem
              key={route.key}
              icon={meta.icon}
              label={meta.label}
              isFocused={isFocused}
              palette={palette}
              accessibilityLabel={options?.tabBarAccessibilityLabel ?? meta.label}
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
  );
}

type TabItemProps = {
  icon: IconName;
  label: string;
  isFocused: boolean;
  palette: { pill: string; active: string; inactive: string };
  accessibilityLabel: string;
  onPress: () => void;
  onLongPress: () => void;
};

function TabItem({ icon, label, isFocused, palette, accessibilityLabel, onPress, onLongPress }: TabItemProps) {
  const isReducedMotion = useReducedMotion();
  const progress = useSharedValue(isFocused ? 1 : 0);
  const [labelWidth, setLabelWidth] = useState(0);

  useEffect(() => {
    const target = isFocused ? 1 : 0;
    progress.set(isReducedMotion ? target : withTiming(target, TRANSITION));
  }, [isFocused, isReducedMotion, progress]);

  // Worked out here, on the JS thread: the animated style below runs on the UI thread and
  // may only use plain values captured from outside.
  const pillColor = palette.pill;
  const clearPillColor = withAlpha(palette.pill, 0);

  const containerStyle = useAnimatedStyle(() => ({
    width: interpolate(progress.get(), [0, 1], [SLOT, SLOT + labelWidth + LABEL_GAP]),
    backgroundColor: interpolateColor(progress.get(), [0, 1], [clearPillColor, pillColor]),
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
    >
      <Animated.View style={[styles.item, isFocused && styles.itemShadow, containerStyle]}>
        <AppIcon name={icon} size={ICON_SIZE} color={isFocused ? palette.active : palette.inactive} />
        <TabLabel label={label} color={palette.active} progress={progress} />
        {/* Invisible copy that measures the label once, so the pill knows how wide to grow. */}
        <Text
          style={[styles.label, styles.measure]}
          onLayout={(event) => setLabelWidth(Math.ceil(event.nativeEvent.layout.width))}
          aria-hidden
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

function TabLabel({ label, color, progress }: { label: string; color: string; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.35, 1], [0, 1], 'clamp'),
    transform: [{ translateX: interpolate(progress.get(), [0, 1], [-6, 0]) }],
  }));
  return (
    <Animated.Text style={[styles.label, { color }, style]} numberOfLines={1} importantForAccessibility="no">
      {label}
    </Animated.Text>
  );
}

/** Same colour, fully transparent, so the pill fades rather than flashing grey. */
function withAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith('#') || hex.length !== 7) return `rgba(0, 0, 0, ${alpha})`;
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: SPACING.lg },
  bar: {
    height: TAB_BAR_HEIGHT,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    padding: BAR_PADDING,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    boxShadow: '0px 10px 30px rgba(6, 24, 28, 0.14)',
  },
  item: {
    height: TAB_BAR_HEIGHT - BAR_PADDING * 2,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: (SLOT - ICON_SIZE) / 2,
    gap: LABEL_GAP,
    overflow: 'hidden',
  },
  itemShadow: { boxShadow: '0px 4px 14px rgba(6, 24, 28, 0.12)' },
  label: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 15, lineHeight: 20 },
  measure: { position: 'absolute', opacity: 0, left: -1000 },
});
