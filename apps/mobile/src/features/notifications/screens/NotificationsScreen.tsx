import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppIcon,
  AppSegmentedControl,
  AppText,
  AppTextButton,
  EmptyState,
  Reveal,
  Screen,
  Skeleton,
  SkeletonHandoff,
} from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { NOTIFICATION_KINDS, useNotifications, type AppNotification, type NotificationKind } from '../providers/notifications-provider';

type Filter = 'all' | 'experts' | 'updates';

const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'experts', label: 'Experts' },
  { value: 'updates', label: 'Updates' },
];

const FILTER_KINDS: Record<Filter, readonly NotificationKind[] | null> = {
  all: null,
  experts: ['expert'],
  updates: ['announcement', 'security'],
};

function parseFilter(value?: string): Filter | null {
  if (value === 'all' || value === 'experts' || value === 'updates') return value;
  return null;
}

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function groupLabel(receivedAt: string): string {
  const received = new Date(receivedAt);
  if (Number.isNaN(received.getTime())) return 'Earlier';
  const dayDiff = Math.round((startOfLocalDay(new Date()) - startOfLocalDay(received)) / 86_400_000);
  if (dayDiff <= 0) return 'Today';
  if (dayDiff === 1) return 'Yesterday';
  return 'Earlier';
}

function formatAge(receivedAt: string): string {
  const minutes = Math.round((Date.now() - new Date(receivedAt).getTime()) / 60_000);
  if (minutes < 60) return `${Math.max(minutes, 1)} min`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h`;
  return new Date(receivedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** Everything CalNet and your experts have sent you, newest first. */
export function NotificationsScreen() {
  const router = useRouter();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const { notifications, unreadCount, isLoading, isPushOn, isPushChecked, isEnablingPush, enablePush, markRead, markAllRead } = useNotifications();
  const activeTab = parseFilter(tab);
  const [manualFilter, setManualFilter] = useState<{ forTab: Filter | null; value: Filter } | null>(null);
  const filter: Filter = manualFilter && manualFilter.forTab === activeTab ? manualFilter.value : (activeTab ?? 'all');
  const setFilter = (value: Filter) => setManualFilter({ forTab: activeTab, value });

  const kinds = FILTER_KINDS[filter];
  const shown = notifications.filter((item) => !kinds || kinds.includes(item.kind));
  const groups = ['Today', 'Yesterday', 'Earlier']
    .map((label) => ({ label, items: shown.filter((item) => groupLabel(item.receivedAt) === label) }))
    .filter((group) => group.items.length > 0);

  const open = (item: AppNotification) => {
    markRead(item.id);
    if (item.href) router.push(item.href);
  };

  return (
    <Screen hasNativeHeader>
      {isPushChecked && !isPushOn ? <PushCard isBusy={isEnablingPush} onTurnOn={() => void enablePush()} /> : null}

      <AppSegmentedControl options={FILTERS} selectedValue={filter} onChange={setFilter} accessibilityLabel="Show" />
      {unreadCount > 0 ? (
        <View style={styles.markAll}>
          <AppTextButton label={`Mark ${unreadCount} as read`} onPress={markAllRead} />
        </View>
      ) : null}

      <SkeletonHandoff
        isLoading={isLoading && notifications.length === 0}
        skeleton={<NotificationsSkeleton />}
      >
        <View style={styles.list}>
          {groups.length === 0 ? (
            <EmptyState
              icon="mail"
              title={filter === 'experts' ? 'No messages from experts' : 'You’re all caught up'}
              message={filter === 'experts' ? 'When an expert replies or sends advice, you’ll see it here.' : 'Reminders, records and news from CalNet show up here.'}
            />
          ) : (
            groups.map((group, index) => (
              <Reveal key={group.label} order={index} style={styles.group}>
                <AppText variant="overline" tone="tertiary">
                  {group.label}
                </AppText>
                {group.items.map((item) => (
                  <NotificationRow key={item.id} item={item} onPress={() => open(item)} />
                ))}
              </Reveal>
            ))
          )}
        </View>
      </SkeletonHandoff>

      <AppTextButton label="Choose what you’re notified about" tone="secondary" onPress={() => router.push('/account/preferences')} />
    </Screen>
  );
}

function NotificationsSkeleton() {
  return (
    <View style={styles.list}>
      <Skeleton width={56} height={12} borderRadius={RADIUS.sm} />
      {[0, 1, 2, 3].map((key) => (
        <View key={key} style={styles.skeletonRow}>
          <Skeleton width={42} height={42} borderRadius={RADIUS.lg} />
          <View style={styles.skeletonText}>
            <Skeleton width="35%" height={12} />
            <Skeleton width="72%" height={16} />
            <Skeleton width="90%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

function NotificationRow({ item, onPress }: { item: AppNotification; onPress: () => void }) {
  const { colors } = useAppTheme();
  const kind = NOTIFICATION_KINDS[item.kind];
  const tint = item.kind === 'achievement' ? colors.warning : item.kind === 'security' ? colors.textSecondary : colors.accent;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.isRead ? '' : 'Unread. '}${item.title}. ${item.body}`}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: item.isRead ? 'transparent' : colors.surface, borderColor: item.isRead ? 'transparent' : colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: item.kind === 'achievement' ? colors.warningSoft : colors.surfaceMuted }]}>
        <AppIcon name={kind.icon} size={20} color={tint} />
      </View>
      <View style={styles.flex}>
        <View style={styles.rowTop}>
          <AppText variant="caption" tone="tertiary" style={styles.flex}>
            {kind.label}
          </AppText>
          <AppText variant="caption" tone="tertiary">
            {formatAge(item.receivedAt)}
          </AppText>
          {item.isRead ? null : <View style={[styles.unread, { backgroundColor: colors.accent }]} />}
        </View>
        <AppText variant="bodyStrong">{item.title}</AppText>
        <AppText variant="footnote" tone="secondary">
          {item.body}
        </AppText>
      </View>
    </Pressable>
  );
}

function PushCard({ isBusy, onTurnOn }: { isBusy: boolean; onTurnOn: () => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.push, { backgroundColor: colors.hero }]}>
      <View style={[styles.pushIcon, { backgroundColor: colors.heroSurface }]}>
        <AppIcon name="timer" size={22} color={colors.heroAccent} />
      </View>
      <View style={styles.flex}>
        <AppText variant="heading" style={{ color: colors.onHero }}>
          Get reminders on this phone
        </AppText>
        <AppText variant="footnote" style={{ color: colors.onHeroMuted }}>
          Meal and workout nudges, and replies from your experts.
        </AppText>
      </View>
      <Pressable
        disabled={isBusy}
        onPress={onTurnOn}
        accessibilityRole="button"
        style={({ pressed }) => [styles.pushButton, { backgroundColor: colors.heroAccent, opacity: isBusy || pressed ? 0.8 : 1 }]}
      >
        <AppText variant="bodyStrong" style={{ color: colors.onHeroAccent }}>
          {isBusy ? 'Enabling…' : 'Turn on'}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: SPACING.xl },
  markAll: { marginTop: -SPACING.md, alignItems: 'flex-end' },
  group: { gap: SPACING.sm },
  row: { flexDirection: 'row', gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  skeletonRow: { flexDirection: 'row', gap: SPACING.md, padding: SPACING.md },
  skeletonText: { flex: 1, gap: SPACING.xs, justifyContent: 'center' },
  icon: { width: 42, height: 42, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  unread: { width: 8, height: 8, borderRadius: RADIUS.pill },
  push: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, flexWrap: 'wrap' },
  pushButton: { minHeight: 44, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  pushIcon: { width: 44, height: 44, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
});