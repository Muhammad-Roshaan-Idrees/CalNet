import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppCard, AppText, FormAlert, ListRow, Reveal, Screen } from '@/components/ui';
import { toAuthError } from '@/features/auth/lib/auth-errors';
import { useSession } from '@/features/auth/providers/session-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, SPACING } from '@/theme';

/** Account basics until the full profile panel arrives: who is signed in, security, sign out. */
export function ProfileTabScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { account, signOut } = useSession();
  const [error, setError] = useState<string | null>(null);

  const initials = getInitials(account?.fullName || account?.email || '');

  return (
    <Screen isTabRoot>
      <Reveal order={0}>
        <AppText variant="largeTitle" accessibilityRole="header">
          Profile
        </AppText>
      </Reveal>

      <Reveal order={1} style={styles.identity}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <AppText style={[styles.initials, { color: colors.onPrimary }]}>{initials}</AppText>
        </View>
        <View style={styles.identityText}>
          <AppText variant="heading" numberOfLines={1}>
            {account?.fullName || 'Your account'}
          </AppText>
          <AppText variant="footnote" tone="secondary" numberOfLines={1}>
            {account?.email}
          </AppText>
        </View>
      </Reveal>

      <Reveal order={2} style={styles.group}>
        {error ? <FormAlert message={error} /> : null}
        <AppCard>
          <ListRow
            title="Password & security"
            subtitle="Change password, manage sessions"
            leadingIcon="lock"
            onPress={() => router.push('/security')}
          />
          <ListRow
            title="Sign out"
            leadingIcon="logout"
            isDestructive
            onPress={() => {
              setError(null);
              signOut().catch((caught: unknown) => setError(toAuthError(caught).message));
            }}
          />
        </AppCard>
      </Reveal>
    </Screen>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0];
  return letters.toUpperCase();
}

const AVATAR_SIZE = 56;

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg },
  identityText: { flex: 1, gap: 2 },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontFamily: FONT_FAMILY.displayBold, fontSize: 20, letterSpacing: 0.3 },
  group: { gap: SPACING.md },
});
