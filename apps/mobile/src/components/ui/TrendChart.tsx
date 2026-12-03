import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useAppTheme } from '@/hooks/use-app-theme';

type TrendChartProps = {
  values: readonly number[];
  height: number;
  color?: string;
  accessibilityLabel: string;
};

const INSET = 8;

/** A quiet line over a soft fill, ending in a dot at the latest value. */
export function TrendChart({ values, height, color, accessibilityLabel }: TrendChartProps) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const stroke = color ?? colors.progress;
  const minimum = Math.min(...values);
  const range = Math.max(...values) - minimum || 1;
  const points = values.map((value, index) => ({
    x: INSET + (index / Math.max(values.length - 1, 1)) * (width - INSET * 2),
    y: INSET + (1 - (value - minimum) / range) * (height - INSET * 2),
  }));
  const last = points[points.length - 1];
  const line = points
    .map((point, index) => {
      if (index === 0) return `M${point.x} ${point.y}`;
      const previous = points[index - 1];
      const middle = (previous.x + point.x) / 2;
      return `C${middle} ${previous.y} ${middle} ${point.y} ${point.x} ${point.y}`;
    })
    .join(' ');
  // Gradient ids are global on web, so two charts must not share one.
  const gradientId = `trend-${stroke.replace(/[^a-z0-9]/gi, '')}`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={[styles.chart, { height }]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 && last ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={stroke} stopOpacity={0.22} />
              <Stop offset="1" stopColor={stroke} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={`${line} L${last.x} ${height} L${INSET} ${height} Z`} fill={`url(#${gradientId})`} />
          <Path d={line} stroke={stroke} strokeWidth={3} strokeLinecap="round" fill="none" />
          <Circle cx={last.x} cy={last.y} r={5.5} fill={stroke} stroke={colors.surface} strokeWidth={2.5} />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ chart: { alignSelf: 'stretch' } });
