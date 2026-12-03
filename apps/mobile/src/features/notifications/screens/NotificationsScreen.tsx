import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, AppSegmentedControl, AppText, AppTextButton, EmptyState, Reveal, Screen } from '@/components/ui';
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

function groupLabel(receivedAt: string): string {
  const days = Math.floor((Date.now() - new Date(receivedAt).getTime()) / 86_400_000);
  if (days < 1 && new Date(receivedAt).getDate() === new Date().getDate()) return 'Today';
  if (days < 2) return 'Yesterday';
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
  const { notifications, unreadCount, isPushOn, setPushOn, markRead, markAllRead } = useNotifications();
  const [filter, setFilter] = useState<Filter>('all');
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
      {isPushOn ? null : <PushCard onTurnOn={() => setPushOn(true)} />}

      <AppSegmentedControl options={FILTERS} selectedValue={filter} onChange={setFilter} accessibilityLabel="Show" />
      {unreadCount > 0 ? (
        <View style={styles.markAll}>
          <AppTextButton label={`Mark ${unreadCount} as read`} onPress={markAllRead} />
        </View>
      ) : null}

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

      <AppTextButton label="Choose what you’re notified about" tone="secondary" onPress={() => router.push('/account/preferences')} />
    </Screen>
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

function PushCard({ onTurnOn }: { onTurnOn: () => void }) {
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
        onPress={onTurnOn}
        accessibilityRole="button"
        style={({ pressed }) => [styles.pushButton, { backgroundColor: colors.heroAccent, opacity: pressed ? 0.8 : 1 }]}
      >
        <AppText variant="bodyStrong" style={{ color: colors.onHeroAccent }}>
          Turn on
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  markAll: { marginTop: -SPACING.md, alignItems: 'flex-end' },
  group: { gap: SPACING.sm },
  row: { flexDirection: 'row', gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  icon: { width: 42, height: 42, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  unread: { width: 8, height: 8, borderRadius: 4 },
  push: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, flexWrap: 'wrap' },
  pushButton: { height: 44, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  pushIcon: { width: 44, height: 44, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
});
