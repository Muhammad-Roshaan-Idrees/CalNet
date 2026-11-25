import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS } from '@/theme';

import { useActivation } from '../../lib/use-activation';
import { cardStyles } from './card-styles';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const RING_SIZE = 54;
const RING_STROKE = 6;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const DAY_PROGRESS = 0.64;

const MACROS = [
  { key: 'protein', label: 'Protein', value: '92 g', share: 0.66 },
  { key: 'carbs', label: 'Carbs', value: '156 g', share: 0.71 },
  { key: 'fat', label: 'Fat', value: '41 g', share: 0.58 },
] as const;

/** The daily summary: calories against target and the three macros (food diary + daily summary). */
export function NutritionCard({ isActive }: { isActive: boolean }) {
  const { colors } = useAppTheme();
  const fill = useActivation(isActive, 260, 900);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - DAY_PROGRESS * fill.get()),
  }));

  return (
    <View style={[cardStyles.card, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={{ width: RING_SIZE, height: RING_SIZE }}>
          <Svg width={RING_SIZE} height={RING_SIZE} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              stroke={colors.progressTrack}
              strokeWidth={RING_STROKE}
              fill="none"
            />
            <AnimatedCircle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              stroke={colors.accent}
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              fill="none"
              animatedProps={ringProps}
            />
          </Svg>
          <View style={[StyleSheet.absoluteFill, styles.ringCenter]}>
            <Text style={[cardStyles.small, { color: colors.textPrimary }]}>64%</Text>
          </View>
        </View>
        <View style={styles.headerText}>
          <Text style={[cardStyles.overline, { color: colors.textTertiary }]}>Today</Text>
          <Text style={[cardStyles.value, { color: colors.textPrimary }]}>
            1,410 <Text style={[cardStyles.label, { color: colors.textSecondary }]}>/ 2,200 kcal</Text>
          </Text>
          <Text style={[cardStyles.label, { color: colors.accent }]}>790 kcal left</Text>
        </View>
      </View>

      <View style={styles.macros}>
        {MACROS.map((macro, index) => (
          <MacroBar
            key={macro.key}
            label={macro.label}
            value={macro.value}
            share={macro.share}
            color={colors[macro.key]}
            trackColor={colors.progressTrack}
            textColor={colors.textSecondary}
            valueColor={colors.textPrimary}
            fill={fill}
            index={index}
          />
        ))}
      </View>
    </View>
  );
}

type MacroBarProps = {
  label: string;
  value: string;
  share: number;
  color: string;
  trackColor: string;
  textColor: string;
  valueColor: string;
  fill: SharedValue<number>;
  index: number;
};

function MacroBar({ label, value, share, color, trackColor, textColor, valueColor, fill, index }: MacroBarProps) {
  const barStyle = useAnimatedStyle(() => {
    const start = 0.15 + index * 0.12;
    const local = interpolate(fill.get(), [start, Math.min(start + 0.6, 1)], [0, 1], 'clamp');
    return { transform: [{ scaleX: local * share }] };
  });

  return (
    <View style={styles.macro}>
      <Text style={[cardStyles.label, { color: textColor }]}>{label}</Text>
      <Text style={[cardStyles.small, { color: valueColor }]}>{value}</Text>
      <View style={[styles.track, { backgroundColor: trackColor }]}>
        <Animated.View style={[styles.bar, { backgroundColor: color }, barStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerText: { flex: 1, gap: 1 },
  ringCenter: { alignItems: 'center', justifyContent: 'center' },
  macros: { flexDirection: 'row', gap: 10 },
  macro: { flex: 1, gap: 3 },
  track: { height: 4, borderRadius: RADIUS.pill, overflow: 'hidden', marginTop: 3 },
  bar: { width: '100%', height: '100%', borderRadius: RADIUS.pill, transformOrigin: 'left center' },
});
