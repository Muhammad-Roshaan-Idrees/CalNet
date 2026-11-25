import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS } from '@/theme';

export const WHEEL_ITEM_HEIGHT = 44;
/** Rows visible at once; the middle one is the selection. Must be odd. */
const VISIBLE_ROWS = 5;
const SIDE_ROWS = (VISIBLE_ROWS - 1) / 2;
const IS_WEB = Platform.OS === 'web';
/** Web has no "scroll ended" event; settle after the wheel has been still this long. */
const WEB_SETTLE_DELAY = 140;

export type WheelItem = { key: string; label: string };

type WheelPickerProps = {
  items: readonly WheelItem[];
  selectedIndex: number;
  onChange: (index: number) => void;
  accessibilityLabel: string;
  /** Flex share of the row when several wheels sit side by side. */
  flex?: number;
};

/**
 * A scroll wheel like the iOS date picker: rows snap to the centre, neighbours fade and
 * tilt away, and each row passed gives a light haptic tick. Works with touch, mouse wheel
 * and screen readers (adjustable: swipe up/down).
 */
export function WheelPicker({ items, selectedIndex, onChange, accessibilityLabel, flex = 1 }: WheelPickerProps) {
  const { colors } = useAppTheme();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useSharedValue(selectedIndex * WHEEL_ITEM_HEIGHT);
  const settledIndex = useRef(selectedIndex);
  const webTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPlacedInitialRow = useRef(false);
  const lastIndex = items.length - 1;

  const scrollToIndex = (index: number, animated: boolean) => {
    scrollRef.current?.scrollTo({ y: index * WHEEL_ITEM_HEIGHT, animated });
  };

  // Follow outside changes (e.g. 31 → 30 when the month changes).
  useEffect(() => {
    if (selectedIndex === settledIndex.current) return;
    settledIndex.current = selectedIndex;
    scrollToIndex(selectedIndex, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIndex]);

  const settle = (offsetY: number) => {
    const index = Math.min(Math.max(Math.round(offsetY / WHEEL_ITEM_HEIGHT), 0), lastIndex);
    if (Math.abs(offsetY - index * WHEEL_ITEM_HEIGHT) > 1) scrollToIndex(index, true);
    if (index !== settledIndex.current) {
      settledIndex.current = index;
      onChange(index);
    }
  };

  const settleOnWeb = (offsetY: number) => {
    if (webTimer.current) clearTimeout(webTimer.current);
    webTimer.current = setTimeout(() => settle(offsetY), WEB_SETTLE_DELAY);
  };

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.set(event.contentOffset.y);
      if (IS_WEB) scheduleOnRN(settleOnWeb, event.contentOffset.y);
    },
    onMomentumEnd: (event) => {
      scheduleOnRN(settle, event.contentOffset.y);
    },
    onEndDrag: (event) => {
      // A slow release has no momentum phase; settle here instead.
      if (Math.abs(event.velocity?.y ?? 0) < 0.05) scheduleOnRN(settle, event.contentOffset.y);
    },
  });

  // A tick for every row that passes the centre, like a physical wheel.
  useAnimatedReaction(
    () => Math.round(scrollY.get() / WHEEL_ITEM_HEIGHT),
    (current, previous) => {
      if (previous !== null && current !== previous && !IS_WEB) scheduleOnRN(tick);
    },
  );

  return (
    <View
      style={[styles.container, { flex }]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: items[selectedIndex]?.label }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        const next = selectedIndex + (event.nativeEvent.actionName === 'increment' ? 1 : -1);
        if (next < 0 || next > lastIndex) return;
        settledIndex.current = next;
        scrollToIndex(next, false);
        onChange(next);
      }}
    >
      <View pointerEvents="none" style={[styles.band, { backgroundColor: colors.surfaceMuted }]} />
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        decelerationRate="fast"
        nestedScrollEnabled
        contentOffset={{ x: 0, y: selectedIndex * WHEEL_ITEM_HEIGHT }}
        // `contentOffset` is ignored on some platforms (web); place the first row once laid out.
        onLayout={() => {
          if (hasPlacedInitialRow.current) return;
          hasPlacedInitialRow.current = true;
          scrollToIndex(settledIndex.current, false);
        }}
        contentContainerStyle={styles.content}
        importantForAccessibility="no-hide-descendants"
      >
        {items.map((item, index) => (
          <WheelRow
            key={item.key}
            label={item.label}
            index={index}
            scrollY={scrollY}
            color={colors.textPrimary}
            onPress={() => scrollToIndex(index, true)}
          />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

function tick() {
  void Haptics.selectionAsync().catch(() => undefined);
}

type WheelRowProps = {
  label: string;
  index: number;
  scrollY: SharedValue<number>;
  color: string;
  onPress: () => void;
};

function WheelRow({ label, index, scrollY, color, onPress }: WheelRowProps) {
  const style = useAnimatedStyle(() => {
    const distance = (scrollY.get() - index * WHEEL_ITEM_HEIGHT) / WHEEL_ITEM_HEIGHT;
    const away = Math.abs(distance);
    return {
      opacity: interpolate(away, [0, 1, 2, 3], [1, 0.42, 0.16, 0.04], 'clamp'),
      transform: [
        { perspective: 600 },
        { rotateX: `${interpolate(distance, [-3, 0, 3], [52, 0, -52], 'clamp')}deg` },
        { scale: interpolate(away, [0, 1, 2], [1, 0.92, 0.84], 'clamp') },
      ],
    };
  });

  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Animated.Text style={[styles.label, { color }, style]} numberOfLines={1}>
        {label}
      </Animated.Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { height: WHEEL_ITEM_HEIGHT * VISIBLE_ROWS, overflow: 'hidden', justifyContent: 'center' },
  band: {
    position: 'absolute',
    left: 2,
    right: 2,
    top: WHEEL_ITEM_HEIGHT * SIDE_ROWS,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: RADIUS.md,
  },
  content: { paddingVertical: WHEEL_ITEM_HEIGHT * SIDE_ROWS },
  row: { height: WHEEL_ITEM_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: FONT_FAMILY.displaySemiBold, fontSize: 20, lineHeight: 26, fontVariant: ['tabular-nums'] },
});
