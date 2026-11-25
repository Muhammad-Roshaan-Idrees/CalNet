import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { AppIcon } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS } from '@/theme';

import { useActivation } from '../../lib/use-activation';
import { cardStyles } from './card-styles';

/** A confirmed consultation with a verified expert (expert consultation). */
export function ExpertCard({ isActive }: { isActive: boolean }) {
  const { colors } = useAppTheme();
  const confirm = useActivation(isActive, 520, 520);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: confirm.get(),
    transform: [{ scale: interpolate(confirm.get(), [0, 1], [0.6, 1]) }],
  }));

  return (
    <View style={[cardStyles.card, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={[styles.initials, { color: colors.onPrimary }]}>AR</Text>
          <View style={[styles.verified, { backgroundColor: colors.surface }]}>
            <AppIcon name="verified" size={14} color={colors.accent} />
          </View>
        </View>
        <View style={styles.headerText}>
          <Text style={[cardStyles.title, { color: colors.textPrimary }]}>Dr. Amina Riaz</Text>
          <View style={styles.meta}>
            <Text style={[cardStyles.label, { color: colors.textSecondary }]}>Clinical nutritionist</Text>
            <AppIcon name="star" size={11} color={colors.carbs} />
            <Text style={[cardStyles.small, { color: colors.textPrimary }]}>4.9</Text>
          </View>
        </View>
      </View>

      <View style={[styles.slot, { backgroundColor: colors.surfaceMuted }]}>
        <AppIcon name="video" size={15} color={colors.textSecondary} />
        <Text style={[cardStyles.label, styles.slotText, { color: colors.textPrimary }]} numberOfLines={1}>Tomorrow, 10:30</Text>
        <Animated.View style={[styles.booked, { backgroundColor: colors.accentSoft }, badgeStyle]}>
          <AppIcon name="check" size={10} color={colors.accent} />
          <Text style={[cardStyles.small, { color: colors.accent }]}>Booked</Text>
        </Animated.View>
      </View>
    </View>
  );
}

const AVATAR_SIZE = 44;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerText: { flex: 1, gap: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontFamily: FONT_FAMILY.displayBold, fontSize: 15, letterSpacing: 0.3 },
  verified: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingLeft: 10,
    paddingRight: 6,
    borderRadius: RADIUS.md,
  },
  slotText: { flex: 1 },
  booked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: RADIUS.pill,
  },
});
