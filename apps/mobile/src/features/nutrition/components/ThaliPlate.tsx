import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { EASING, FONT_FAMILY, MOTION } from '@/theme';

import type { Nutrients, NutritionTargets } from '../nutrition-types';

const WAVE_HEIGHT = 8;
/** The layout below is drawn for this plate size and scaled to the real one. */
const DESIGN_SIZE = 340;

type ThaliPlateProps = { size: number; totals: Nutrients; targets: NutritionTargets };

/**
 * The day as a thali: one large bowl for calories and a katori each for protein, carbs and
 * fat. Every bowl fills towards its own daily target.
 */
export function ThaliPlate({ size, totals, targets }: ThaliPlateProps) {
  const { colors } = useAppTheme();
  const unit = size / DESIGN_SIZE;
  const caloriesLeft = Math.round(targets.calories - totals.calories);

  return (
    <View
      style={[
        styles.plate,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.hero },
      ]}
    >
      <View style={[styles.rim, { borderRadius: size / 2, borderColor: colors.surfaceMuted, borderWidth: 9 * unit }]} />
      <Bowl
        x={170 * unit}
        y={115 * unit}
        size={162 * unit}
        progress={totals.calories / targets.calories}
        color={colors.accent}
        label={`${Math.round(totals.calories)} of ${targets.calories} kilocalories eaten`}
      >
        <AppText isNumeric style={[styles.calories, { fontSize: 40 * unit, lineHeight: 46 * unit }]}>
          {Math.abs(caloriesLeft).toLocaleString()}
        </AppText>
        <AppText variant="footnote" tone="secondary">
          {caloriesLeft >= 0 ? 'kcal left' : 'kcal over'}
        </AppText>
      </Bowl>
      <Macro x={76 * unit} y={215 * unit} size={92 * unit} name="Protein" value={totals.proteinGrams} target={targets.proteinGrams} color={colors.protein} />
      <Macro x={170 * unit} y={258 * unit} size={92 * unit} name="Carbs" value={totals.carbsGrams} target={targets.carbsGrams} color={colors.carbs} />
      <Macro x={264 * unit} y={215 * unit} size={92 * unit} name="Fat" value={totals.fatGrams} target={targets.fatGrams} color={colors.fat} />
    </View>
  );
}

type MacroProps = { x: number; y: number; size: number; name: string; value: number; target: number; color: string };

function Macro({ name, value, target, ...bowl }: MacroProps) {
  const { colors } = useAppTheme();
  const rounded = Math.round(value);
  const over = rounded - target;
  return (
    <Bowl {...bowl} progress={target > 0 ? value / target : 0} label={`${name}: ${rounded} of ${target} grams`}>
      <AppText isNumeric variant="heading">
        {rounded} g
      </AppText>
      <AppText variant="caption" tone={over > 0 ? undefined : 'secondary'} style={over > 0 ? { color: colors.warning } : undefined}>
        {over > 0 ? `${over} g over` : `/ ${target} g`}
      </AppText>
      <AppText variant="caption" tone="secondary">
        {name}
      </AppText>
    </Bowl>
  );
}

type BowlProps = { x: number; y: number; size: number; progress: number; color: string; label: string; children: ReactNode };

function Bowl({ x, y, size, progress, color, label, children }: BowlProps) {
  const { colors, isDark } = useAppTheme();
  const isReducedMotion = useReducedMotion();
  const level = useSharedValue(0);
  const target = Math.min(Math.max(progress, 0), 1);

  useEffect(() => {
    level.set(isReducedMotion ? target : withTiming(target, { duration: MOTION.long, easing: Easing.bezier(...EASING.emphasized) }));
  }, [isReducedMotion, level, target]);

  // A little extra travel hides the wave completely when the bowl is empty.
  const travel = size + WAVE_HEIGHT;
  const fillStyle = useAnimatedStyle(() => ({ transform: [{ translateY: travel * (1 - level.get()) - WAVE_HEIGHT * level.get() }] }));
  const wave = `M0 ${WAVE_HEIGHT / 2} Q${size * 0.25} ${-WAVE_HEIGHT / 2} ${size * 0.5} ${WAVE_HEIGHT / 2} T${size} ${WAVE_HEIGHT / 2} V${travel * 2} H0 Z`;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={[
        styles.bowl,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          left: x - size / 2,
          top: y - size / 2,
          backgroundColor: colors.surfaceMuted,
          borderColor: colors.border,
        },
      ]}
    >
      <Animated.View style={[styles.fill, fillStyle]}>
        <Svg width={size} height={travel * 2}>
          <Path d={wave} fill={color} fillOpacity={isDark ? 0.34 : 0.26} />
        </Svg>
      </Animated.View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    alignSelf: 'center',
    borderWidth: 1,
    shadowOpacity: 0.12,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
    elevation: 6,
  },
  rim: { position: 'absolute', top: 5, left: 5, right: 5, bottom: 5 },
  bowl: { position: 'absolute', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  fill: { position: 'absolute', top: 0, left: 0 },
  calories: { fontFamily: FONT_FAMILY.displayExtraBold, letterSpacing: -1.2 },
});
