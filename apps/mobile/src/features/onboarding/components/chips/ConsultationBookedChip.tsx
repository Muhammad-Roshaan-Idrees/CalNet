import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { EASING, FONT_FAMILY, MOTION, RADIUS } from '@/theme';

import type { OnboardingPalette } from '../../onboarding-tokens';
import { chipStyles } from './chip-styles';

type ConsultationBookedChipProps = { palette: OnboardingPalette; isActive: boolean };

const BADGE_SIZE = 36;
const BADGE_DELAY_MS = 500;

/** A confirmed video consultation (M5 booking confirmation). */
export function ConsultationBookedChip({ palette, isActive }: ConsultationBookedChipProps) {
  const badge = useSharedValue(0);

  useEffect(() => {
    badge.set(
      isActive
        ? withDelay(BADGE_DELAY_MS, withTiming(1, { duration: MOTION.surfaceEnter, easing: Easing.bezier(...EASING.enter) }))
        : 0,
    );
  }, [isActive, badge]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badge.get(),
    transform: [{ scale: 0.5 + badge.get() * 0.5 }],
  }));

  return (
    <View style={[chipStyles.card, styles.card, { backgroundColor: palette.chipBackground, borderColor: palette.chipBorder }]}>
      <Animated.View style={[styles.badge, { backgroundColor: palette.bookedBadge }, badgeStyle]}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
          <Path d="M20 6 9 17l-5-5" stroke={palette.bookedBadgeIcon} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: palette.text }]}>Consultation booked</Text>
        <Text style={[styles.detail, { color: palette.textMuted }]}>Tomorrow · 10:30 AM · Video call</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 16 },
  badge: { width: BADGE_SIZE, height: BADGE_SIZE, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  text: { gap: 2 },
  title: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 14, lineHeight: 20 },
  detail: { fontFamily: FONT_FAMILY.bodyRegular, fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
});
