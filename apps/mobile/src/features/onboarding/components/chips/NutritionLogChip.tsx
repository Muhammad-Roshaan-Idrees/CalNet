import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { EASING, FONT_FAMILY, RADIUS } from '@/theme';

import type { OnboardingPalette } from '../../onboarding-tokens';
import { chipStyles } from './chip-styles';

type NutritionLogChipProps = { palette: OnboardingPalette; isActive: boolean };

const DAILY_PROGRESS = 0.58;
const FILL_DELAY_MS = 450;
const FILL_DURATION_MS = 700;

/** A meal just logged and the day's calorie bar filling (M3 food diary + daily summary). */
export function NutritionLogChip({ palette, isActive }: NutritionLogChipProps) {
  const fill = useSharedValue(0);

  useEffect(() => {
    fill.set(
      isActive
        ? withDelay(FILL_DELAY_MS, withTiming(DAILY_PROGRESS, { duration: FILL_DURATION_MS, easing: Easing.bezier(...EASING.emphasized) }))
        : 0,
    );
  }, [isActive, fill]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));

  return (
    <View style={[chipStyles.card, styles.card, { backgroundColor: palette.chipBackground, borderColor: palette.chipBorder }]}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: palette.textMuted }]}>Lunch logged</Text>
        <Text style={[styles.value, { color: palette.calorieText }]}>+520 kcal</Text>
      </View>
      <View style={[styles.track, { backgroundColor: palette.calorieTrack }]}>
        <Animated.View style={[styles.fill, { backgroundColor: palette.calorieFill }, fillStyle]} />
      </View>
      <Text style={[styles.label, { color: palette.textMuted }]}>1,420 kcal left today</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: 214, gap: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  label: { fontFamily: FONT_FAMILY.bodyMedium, fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  value: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: RADIUS.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: RADIUS.pill },
});
