import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppIcon,
  AppInput,
  AppText,
  FormAlert,
  HoldToConfirmButton,
  OfflineNotice,
  Reveal,
  Screen,
} from '@/components/ui';
import { toAuthError } from '@/features/auth/lib/auth-errors';
import { useSession } from '@/features/auth/providers/session-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RemoteError } from '@/lib/supabase/remote-error';
import { RADIUS, SPACING } from '@/theme';

const CONFIRM_WORD = 'DELETE';

const CONSEQUENCES = [
  { title: 'Access ends straight away', text: 'You are signed out of every device.' },
  { title: 'Your data is removed', text: 'Profile, photo, diary, workouts, and preferences are deleted.' },
  { title: 'This can’t be undone', text: 'You would need to create a new account.' },
] as const;

/** FR-UA-03: permanent deletion after confirming identity. Needs a connection. */
export function DeleteAccountScreen() {
  const { colors } = useAppTheme();
  const { deleteAccount, hasPassword } = useSession();
  const [password, setPassword] = useState('');
  const [phrase, setPhrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setDeleting] = useState(false);

  const hasValidPhrase = phrase.trim().toUpperCase() === CONFIRM_WORD;
  const canDelete = hasValidPhrase && (!hasPassword || password.length > 0);
  const disabledHint = hasPassword
    ? 'Enter password and type DELETE to unlock'
    : 'Type DELETE above to unlock';

  const handleDelete = async () => {
    if (!canDelete || isDeleting) return;
    setError(null);
    setDeleting(true);
    try {
      // On success the session ends and the app returns to the start.
      await deleteAccount(hasPassword ? password : undefined);
    } catch (caught) {
      setError(caught instanceof RemoteError ? caught.message : toAuthError(caught).message);
      setDeleting(false);
    }
  };

  return (
    <Screen
      hasNativeHeader
      footer={
        <HoldToConfirmButton
          label="Hold to delete account"
          holdingLabel="Keep holding to permanently delete…"
          disabledHint={disabledHint}
          holdDurationMs={1500}
          icon="delete"
          onConfirm={() => void handleDelete()}
          isLoading={isDeleting}
          isDisabled={!canDelete}
        />
      }
    >
      <OfflineNotice message="You’re offline. Deleting needs a connection." />
      <Reveal order={0} style={styles.hero}>
        <View style={[styles.badge, { backgroundColor: colors.dangerSoft }]}>
          <AppIcon name="delete" size={24} color={colors.danger} />
        </View>
        <AppText variant="title">Delete your account?</AppText>
        <AppText variant="body" tone="secondary">
          This permanently removes your CalNet account and synced data.
        </AppText>
      </Reveal>

      <Reveal order={1} style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {CONSEQUENCES.map((item, index) => (
          <View key={item.title} style={styles.item}>
            <AppText variant="footnoteStrong" tone="tertiary" isNumeric>
              {String(index + 1).padStart(2, '0')}
            </AppText>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{item.title}</AppText>
              <AppText variant="footnote" tone="secondary">
                {item.text}
              </AppText>
            </View>
          </View>
        ))}
      </Reveal>

      <Reveal order={2} style={styles.group}>
        {error ? <FormAlert message={error} /> : null}
        {hasPassword ? (
          <AppInput
            label="Current password"
            value={password}
            onChangeText={setPassword}
            isPassword
            autoComplete="current-password"
          />
        ) : (
          <FormAlert
            tone="info"
            message="You signed in with Google. Type DELETE below, then press and hold the button to permanently delete your account."
          />
        )}
        <AppInput
          label={`Type ${CONFIRM_WORD} to confirm`}
          value={phrase}
          onChangeText={setPhrase}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder={CONFIRM_WORD}
        />
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: SPACING.sm },
  badge: { width: 52, height: 52, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.xs },
  list: { borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, padding: SPACING.lg, gap: SPACING.lg },
  item: { flexDirection: 'row', gap: SPACING.md },
  flex: { flex: 1, gap: 2 },
  group: { gap: SPACING.lg },
});