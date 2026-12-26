import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppButton, AppInput, AppText, FormAlert, OfflineNotice, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useZodForm } from '@/hooks/use-zod-form';
import { RADIUS, SPACING } from '@/theme';

import { changePasswordSchema } from '../auth-schema';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { toAuthError } from '../lib/auth-errors';
import { useSession } from '../providers/session-provider';

const EMPTY_FORM = { currentPassword: '', password: '', confirmPassword: '' };

/** Change password (FR-09) and end sessions on this or every device (FR-10, FR-11). */
export function SecurityScreen() {
  const { colors } = useAppTheme();
  const { changePassword, signOut, signOutEverywhere, hasPassword } = useSession();
  const newRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);
  const form = useZodForm(changePasswordSchema, EMPTY_FORM);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [isSaving, setSaving] = useState(false);
  const [isConfirmingSignOutAll, setConfirmingSignOutAll] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [pendingSignOut, setPendingSignOut] = useState<'this' | 'all' | null>(null);

  const handleChangePassword = async () => {
    const values = form.validate();
    if (!values) return;
    setMessage(null);
    setSaving(true);
    try {
      await changePassword(values.currentPassword, values.password);
      form.setValues(EMPTY_FORM);
      setMessage({ tone: 'success', text: 'Password updated. Other devices were signed out.' });
    } catch (error) {
      setMessage({ tone: 'error', text: toAuthError(error).message });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async (scope: 'this' | 'all') => {
    setSessionError(null);
    setPendingSignOut(scope);
    try {
      await (scope === 'all' ? signOutEverywhere() : signOut());
    } catch (error) {
      setSessionError(toAuthError(error).message);
      setPendingSignOut(null);
    }
  };

  return (
    <Screen hasNativeHeader>
      <OfflineNotice />

      <Reveal order={0} style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText variant="heading">Change password</AppText>
          <AppText variant="footnote" tone="secondary">
            You’ll stay signed in here; other devices will be signed out.
          </AppText>
        </View>
        {hasPassword ? (<>
        {message ? <FormAlert tone={message.tone} message={message.text} /> : null}
        <AppInput
          label="Current password"
          value={form.values.currentPassword}
          onChangeText={(text) => form.setField('currentPassword', text)}
          errorMessage={form.errors.currentPassword}
          isPassword
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => newRef.current?.focus()}
        />
        <View style={styles.passwordGroup}>
          <AppInput
            ref={newRef}
            label="New password"
            value={form.values.password}
            onChangeText={(text) => form.setField('password', text)}
            errorMessage={form.errors.password}
            isPassword
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => confirmRef.current?.focus()}
          />
          <PasswordStrengthMeter password={form.values.password} />
        </View>
        <AppInput
          ref={confirmRef}
          label="Confirm new password"
          value={form.values.confirmPassword}
          onChangeText={(text) => form.setField('confirmPassword', text)}
          errorMessage={form.errors.confirmPassword}
          isPassword
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={handleChangePassword}
        />
        <AppButton label="Update password" onPress={handleChangePassword} isLoading={isSaving} />
        </>) : (
          <FormAlert tone="info" message="You signed in with Google. Manage your password in your Google Account." />
        )}
      </Reveal>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <Reveal order={1} style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText variant="heading">Sessions</AppText>
          <AppText variant="footnote" tone="secondary">
            Sign out here, or end every session if you’ve lost a device.
          </AppText>
        </View>
        {sessionError ? <FormAlert message={sessionError} /> : null}
        <AppButton
          label="Sign out of this device"
          variant="secondary"
          icon="logout"
          onPress={() => void handleSignOut('this')}
          isLoading={pendingSignOut === 'this'}
          isDisabled={pendingSignOut !== null}
        />
        {isConfirmingSignOutAll ? (
          <Reveal style={[styles.confirmBox, { backgroundColor: colors.dangerSoft }]}>
            <AppText variant="footnote" style={{ color: colors.danger }}>
              Every device, including this one, will need to sign in again.
            </AppText>
            <View style={styles.confirmActions}>
              <AppButton
                label="Cancel"
                variant="secondary"
                size="medium"
                style={styles.flex}
                onPress={() => setConfirmingSignOutAll(false)}
                isDisabled={pendingSignOut !== null}
              />
              <AppButton
                label="Sign out all"
                variant="destructive"
                size="medium"
                style={styles.flex}
                onPress={() => void handleSignOut('all')}
                isLoading={pendingSignOut === 'all'}
              />
            </View>
          </Reveal>
        ) : (
          <AppButton
            label="Sign out of all devices"
            variant="destructive"
            onPress={() => setConfirmingSignOutAll(true)}
            isDisabled={pendingSignOut !== null}
          />
        )}
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: SPACING.lg },
  sectionHeader: { gap: SPACING.xs },
  passwordGroup: { gap: SPACING.sm },
  divider: { height: StyleSheet.hairlineWidth },
  confirmBox: { gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.lg },
  confirmActions: { flexDirection: 'row', gap: SPACING.sm },
  flex: { flex: 1 },
});
