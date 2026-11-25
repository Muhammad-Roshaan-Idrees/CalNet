import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppButton, AppIcon, AppInput, AppText, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useZodForm } from '@/hooks/use-zod-form';
import { SPACING } from '@/theme';

import { newPasswordSchema, PASSWORD_MIN_LENGTH } from '../auth-schema';
import { AuthHeader } from '../components/AuthHeader';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { toAuthError } from '../lib/auth-errors';
import { useSession } from '../providers/session-provider';

/** How long the "Password updated" confirmation stays before the app opens. */
const SUCCESS_HOLD_MS = 1400;

/** Step 3 of a reset: reachable only with a verified reset code (recovery session). */
export function ResetPasswordScreen() {
  const { completePasswordReset, finishPasswordRecovery, cancelPasswordReset } = useSession();
  const confirmRef = useRef<TextInputInstance>(null);
  const form = useZodForm(newPasswordSchema, { password: '', confirmPassword: '' });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setSaving] = useState(false);
  const [isDone, setDone] = useState(false);

  useEffect(() => {
    if (!isDone) return;
    const timer = setTimeout(finishPasswordRecovery, SUCCESS_HOLD_MS);
    return () => clearTimeout(timer);
  }, [isDone, finishPasswordRecovery]);

  const handleSubmit = async () => {
    const values = form.validate();
    if (!values) return;
    setError(null);
    setSaving(true);
    try {
      await completePasswordReset(values.password);
      setDone(true);
    } catch (caught) {
      setError(toAuthError(caught).message);
    } finally {
      setSaving(false);
    }
  };

  if (isDone) return <PasswordUpdated />;

  return (
    <Screen
      footer={
        <>
          <AppButton label="Update password" onPress={handleSubmit} isLoading={isSaving} />
          <View style={styles.center}>
            <AppTextButton label="Cancel" tone="secondary" onPress={() => void cancelPasswordReset()} />
          </View>
        </>
      }
    >
      <AuthHeader icon="lock" title="New password" subtitle={`Use at least ${PASSWORD_MIN_LENGTH} characters.`} />
      <Reveal order={2} style={styles.group}>
        {error ? <FormAlert message={error} /> : null}
        <View style={styles.passwordGroup}>
          <AppInput
            label="New password"
            value={form.values.password}
            onChangeText={(text) => form.setField('password', text)}
            errorMessage={form.errors.password}
            isPassword
            autoFocus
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
          label="Confirm password"
          value={form.values.confirmPassword}
          onChangeText={(text) => form.setField('confirmPassword', text)}
          errorMessage={form.errors.confirmPassword}
          isPassword
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />
      </Reveal>
    </Screen>
  );
}

function PasswordUpdated() {
  const { colors } = useAppTheme();
  return (
    <Screen isScrollable={false} contentStyle={styles.successContent}>
      <Reveal style={[styles.successBadge, { backgroundColor: colors.accentSoft }]}>
        <AppIcon name="check" size={34} color={colors.accent} />
      </Reveal>
      <Reveal order={2} style={styles.successText}>
        <AppText variant="title" align="center" accessibilityRole="header">
          Password updated
        </AppText>
        <AppText variant="body" tone="secondary" align="center">
          Other devices have been signed out.
        </AppText>
      </Reveal>
    </Screen>
  );
}

const BADGE_SIZE = 80;

const styles = StyleSheet.create({
  group: { gap: SPACING.lg },
  passwordGroup: { gap: SPACING.sm },
  center: { alignItems: 'center' },
  successContent: { alignItems: 'center', justifyContent: 'center', gap: SPACING.xl },
  successBadge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successText: { gap: SPACING.sm, alignItems: 'center' },
});
