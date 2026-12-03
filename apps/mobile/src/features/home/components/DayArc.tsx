import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY } from '@/theme';

const STROKE = 18;
const GAP_DEGREES = 4;

export type DayArcSegment = { key: string; label: string; calories: number; budget: number };

type DayArcProps = { width: number; segments: readonly DayArcSegment[]; caloriesLeft: number };

/**
 * The day from breakfast to snacks as one arc. Each meal owns a stretch sized by its share of
 * the target and fills as food is logged, so a skipped meal shows as a gap.
 */
export function DayArc({ width, segments, caloriesLeft }: DayArcProps) {
  const { colors } = useAppTheme();
  const radius = (width - STROKE) / 2;
  const center = width / 2;
  const height = center + 2;
  const totalBudget = segments.reduce((sum, segment) => sum + segment.budget, 0);
  const availableDegrees = 180 - GAP_DEGREES * (segments.length - 1);

  // 180° is the left end of the arc, 0° the right end.
  const toPoint = (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    return `${center + radius * Math.cos(radians)} ${center - radius * Math.sin(radians)}`;
  };
  const toPath = (from: number, to: number) => `M${toPoint(from)} A${radius} ${radius} 0 0 1 ${toPoint(to)}`;

  const arcs = segments.map((segment, index) => {
    const budgetBefore = segments.slice(0, index).reduce((sum, item) => sum + item.budget, 0);
    const start = 180 - (budgetBefore / totalBudget) * availableDegrees - index * GAP_DEGREES;
    const span = (segment.budget / totalBudget) * availableDegrees;
    const share = Math.min(segment.calories / segment.budget, 1);
    return { key: segment.key, track: toPath(start, start - span), fill: share > 0 ? toPath(start, start - span * share) : null };
  });

  return (
    <View
      accessible
      accessibilityLabel={`${Math.abs(caloriesLeft)} kilocalories ${caloriesLeft >= 0 ? 'left' : 'over'} today`}
      style={[styles.arc, { width, height }]}
    >
      <Svg width={width} height={height}>
        {arcs.map((arc) => (
          <Path key={arc.key} d={arc.track} stroke={colors.heroTrack} strokeWidth={STROKE} fill="none" />
        ))}
        {arcs.map((arc) => (arc.fill ? <Path key={arc.key} d={arc.fill} stroke={colors.heroAccent} strokeWidth={STROKE} fill="none" /> : null))}
      </Svg>
      <View style={styles.center}>
        <AppText isNumeric style={[styles.value, { color: colors.onHero }]}>
          {Math.abs(caloriesLeft).toLocaleString()}
        </AppText>
        <AppText variant="callout" style={{ color: colors.onHeroMuted }}>
          {caloriesLeft >= 0 ? 'kcal left today' : 'kcal over today'}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  arc: { alignSelf: 'center' },
  center: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  value: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 58, lineHeight: 64, letterSpacing: -2 },
});
