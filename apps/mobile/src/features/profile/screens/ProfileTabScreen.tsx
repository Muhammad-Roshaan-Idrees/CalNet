import Constants from 'expo-constants';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppCard, AppIcon, AppText, FormAlert, ListRow, Reveal, Screen } from '@/components/ui';
import { toAuthError } from '@/features/auth/lib/auth-errors';
import { useSession } from '@/features/auth/providers/session-provider';
import { usePreferences } from '@/features/preferences/providers/preferences-provider';
import { SyncStatusRow } from '@/features/sync/components/SyncStatusRow';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatWeight } from '@/lib/units';
import { RADIUS, SPACING } from '@/theme';

import { Avatar } from '../components/Avatar';
import { GOAL_OPTIONS } from '../profile-types';

/** The account hub: identity, today's plan in brief, and every account setting. */
export function ProfileTabScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { account, signOut } = useSession();
  const { preferences } = usePreferences();
  const [error, setError] = useState<string | null>(null);

  if (!account) return null;
  const goalLabel = GOAL_OPTIONS.find((option) => option.value === account.profile?.goal)?.label ?? '—';
  const memberSince = account.createdAt
    ? new Date(account.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null;
  const open = (href: Href) => router.push(href);

  return (
    <Screen isTabRoot>
      <Reveal order={0}>
        <AppText variant="largeTitle" accessibilityRole="header">
          Profile
        </AppText>
      </Reveal>

      <Reveal order={1}>
        <Pressable
          onPress={() => open('/account/details')}
          accessibilityRole="button"
          accessibilityLabel="Edit personal details"
          style={({ pressed }) => [styles.identity, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}
        >
          <Avatar name={account.fullName || account.email} imageUrl={account.details.avatarUrl} size={64} />
          <View style={styles.identityText}>
            <AppText variant="heading" numberOfLines={1}>
              {account.fullName || 'Your account'}
            </AppText>
            <AppText variant="footnote" tone="secondary" numberOfLines={1}>
              {account.email}
            </AppText>
            {memberSince ? (
              <AppText variant="caption" tone="tertiary">
                Member since {memberSince}
              </AppText>
            ) : null}
          </View>
          <AppIcon name="chevronRight" size={18} color={colors.textTertiary} />
        </Pressable>
      </Reveal>

      <Reveal order={2} style={styles.stats}>
        <Stat label="Daily target" value={account.targets ? `${account.targets.calories.toLocaleString()}` : '—'} unit="kcal" />
        <Stat label="Goal" value={goalLabel} />
        <Stat label="Weight" value={account.profile ? formatWeight(account.profile.weightKg, preferences.units) : '—'} />
      </Reveal>

      <Reveal order={3}>
        <SyncStatusRow />
      </Reveal>

      <Reveal order={4} style={styles.group}>
        <SectionLabel>Account</SectionLabel>
        <AppCard isList>
          <ListRow title="Personal details" subtitle="Name, photo, birthday, contact" leadingIcon="person" onPress={() => open('/account/details')} />
          <ListRow title="Body & goals" subtitle="Height, weight, activity, targets" leadingIcon="target" onPress={() => open('/account/body')} />
          <ListRow title="Weight history" subtitle="Every weigh-in, as a trend" leadingIcon="scale" onPress={() => open('/account/weight')} />
        </AppCard>
      </Reveal>

      <Reveal order={5} style={styles.group}>
        <SectionLabel>Settings</SectionLabel>
        <AppCard isList>
          <ListRow title="Preferences" subtitle="Units, appearance, notifications" leadingIcon="sparkles" onPress={() => open('/account/preferences')} />
          <ListRow title="Notifications" subtitle="Reminders, experts, news" leadingIcon="bell" onPress={() => open('/notifications')} />
          <ListRow title="Email address" subtitle={account.email} leadingIcon="mail" onPress={() => open('/account/email')} />
          <ListRow title="Password & security" subtitle="Change password, sessions" leadingIcon="lock" onPress={() => open('/security')} />
        </AppCard>
      </Reveal>

      <Reveal order={6} style={styles.group}>
        <SectionLabel>More</SectionLabel>
        <AppCard isList>
          <ListRow title="Become an expert" subtitle="Offer consultations on CalNet" leadingIcon="verified" onPress={() => open('/account/expert')} />
          <ListRow title="Help & feedback" subtitle="Questions, support, legal" leadingIcon="info" onPress={() => open('/account/help')} />
        </AppCard>
      </Reveal>

      <Reveal order={7} style={styles.group}>
        {error ? <FormAlert message={error} /> : null}
        <AppCard isList>
          <ListRow
            title="Sign out"
            leadingIcon="logout"
            onPress={() => {
              setError(null);
              signOut().catch((caught: unknown) => setError(toAuthError(caught).message));
            }}
          />
          <ListRow title="Delete account" leadingIcon="delete" isDestructive onPress={() => open('/account/delete')} />
        </AppCard>
        <AppText variant="caption" tone="tertiary" align="center">
          CalNet {Constants.expoConfig?.version ?? ''}
        </AppText>
      </Reveal>
    </Screen>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <AppText variant="caption" tone="tertiary">
        {label}
      </AppText>
      <AppText variant="bodyStrong" numberOfLines={1} isNumeric>
        {value}
        {unit ? (
          <AppText variant="caption" tone="secondary">
            {' '}
            {unit}
          </AppText>
        ) : null}
      </AppText>
    </View>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <AppText variant="overline" tone="tertiary" style={styles.sectionLabel}>
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: RADIUS.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  identityText: { flex: 1, gap: 2 },
  stats: { flexDirection: 'row', gap: SPACING.sm },
  stat: { flex: 1, gap: 2, padding: SPACING.md, borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth },
  group: { gap: SPACING.sm },
  sectionLabel: { marginLeft: SPACING.xs },
});
