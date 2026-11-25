import { useNetworkState } from 'expo-network';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { AppText } from './AppText';
import { Reveal } from './Reveal';

/** A small pill that appears only while the device has no internet connection. */
export function OfflineNotice({ message = 'You’re offline' }: { message?: string }) {
  const { colors } = useAppTheme();
  const network = useNetworkState();
  // Only a definite "no connection". Android's "internet reachable" probe can report false on
  // working networks, and unknown (undefined) counts as online so the pill never flashes.
  const isOffline = network.isConnected === false;
  if (!isOffline) return null;

  return (
    <Reveal style={styles.row}>
      <View
        style={[styles.pill, { backgroundColor: colors.warningSoft }]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <View style={[styles.dot, { backgroundColor: colors.warning }]} />
        <AppText variant="caption" style={{ color: colors.warning }}>
          {message}
        </AppText>
      </View>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
