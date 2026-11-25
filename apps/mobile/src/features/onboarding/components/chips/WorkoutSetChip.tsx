import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FONT_FAMILY, RADIUS } from '@/theme';

import { WORKOUT_CHIP_COLORS } from '../../onboarding-tokens';
import { chipStyles } from './chip-styles';

type WorkoutSetChipProps = { isActive: boolean };

/** Sample session time the timer starts from (28 min 36 s). */
const SESSION_START_SECONDS = 28 * 60 + 36;
const TICK_MS = 1000;

function formatDuration(totalSeconds: number): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return `${pad(hours)}:${pad(minutes)}:${pad(totalSeconds % 60)}`;
}

/** A live set being logged (M4 workout session: actual sets, reps and weight). */
export function WorkoutSetChip({ isActive }: WorkoutSetChipProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(SESSION_START_SECONDS);

  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => setElapsedSeconds((seconds) => seconds + 1), TICK_MS);
    return () => clearInterval(timer);
  }, [isActive]);

  return (
    <View style={[chipStyles.card, styles.card]}>
      <View style={styles.header}>
        <View style={styles.liveDot} />
        <Text style={styles.label}>Bicep Curl · Set 3 of 4</Text>
      </View>
      <Text style={styles.timer}>{formatDuration(elapsedSeconds)}</Text>
      <Text style={styles.stats}>12 reps · 14 kg</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 6,
    paddingHorizontal: 16,
    backgroundColor: WORKOUT_CHIP_COLORS.background,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    boxShadow: '0px 8px 28px rgba(0, 0, 0, 0.25)',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 7, height: 7, borderRadius: RADIUS.pill, backgroundColor: WORKOUT_CHIP_COLORS.accent },
  label: { fontFamily: FONT_FAMILY.bodyMedium, fontSize: 12, lineHeight: 16, color: WORKOUT_CHIP_COLORS.label },
  timer: {
    fontFamily: FONT_FAMILY.monoSemiBold,
    fontSize: 22,
    lineHeight: 26,
    color: WORKOUT_CHIP_COLORS.value,
    fontVariant: ['tabular-nums'],
  },
  stats: { fontFamily: FONT_FAMILY.monoMedium, fontSize: 13, lineHeight: 18, color: WORKOUT_CHIP_COLORS.accent },
});
