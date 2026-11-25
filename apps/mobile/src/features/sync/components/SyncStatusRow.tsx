import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppIcon, AppText, AppTextButton } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { useSync } from '../providers/sync-provider';

/** One quiet line telling the user whether their changes are on the server yet. */
export function SyncStatusRow() {
  const { colors } = useAppTheme();
  const { isOnline, isSyncing, pendingCount, rejected, syncNow, dismissRejected } = useSync();

  if (rejected.length > 0) {
    return (
      <View style={[styles.row, { backgroundColor: colors.dangerSoft }]} accessibilityLiveRegion="polite">
        <AppIcon name="error" size={18} color={colors.danger} />
        <AppText variant="footnote" style={[styles.text, { color: colors.danger }]} numberOfLines={2}>
          A change couldn’t be saved: {rejected[0].reason}
        </AppText>
        <AppTextButton label="Dismiss" tone="danger" onPress={() => void dismissRejected()} />
      </View>
    );
  }

  const changes = `${pendingCount} ${pendingCount === 1 ? 'change' : 'changes'}`;
  const state = !isOnline
    ? { icon: 'info' as const, text: pendingCount > 0 ? `Offline · ${changes} saved on this phone` : 'Offline · everything still works', tone: colors.warning, background: colors.warningSoft }
    : isSyncing
      ? { icon: null, text: 'Syncing your changes…', tone: colors.textSecondary, background: colors.surfaceMuted }
      : pendingCount > 0
        ? { icon: 'history' as const, text: `${changes} waiting to sync`, tone: colors.textSecondary, background: colors.surfaceMuted }
        : { icon: 'checkCircle' as const, text: 'All changes saved', tone: colors.success, background: colors.accentSoft };

  return (
    <View style={[styles.row, { backgroundColor: state.background }]} accessibilityLiveRegion="polite">
      {state.icon ? <AppIcon name={state.icon} size={18} color={state.tone} /> : <ActivityIndicator size="small" color={state.tone} />}
      <AppText variant="footnote" style={[styles.text, { color: state.tone }]}>
        {state.text}
      </AppText>
      {isOnline && pendingCount > 0 && !isSyncing ? <AppTextButton label="Sync now" onPress={() => void syncNow()} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    minHeight: 44,
    borderRadius: RADIUS.md,
  },
  text: { flex: 1 },
});
