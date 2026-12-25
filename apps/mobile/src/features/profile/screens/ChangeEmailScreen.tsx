import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppInput, AppText, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { AuthError } from '@/features/auth/auth-types';
import { OtpInput } from '@/features/auth/components/OtpInput';
import { ResendCodeButton } from '@/features/auth/components/ResendCodeButton';
import { toAuthError } from '@/features/auth/lib/auth-errors';
import { useSession } from '@/features/auth/providers/session-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

type Step = 'email' | 'code' | 'done';

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CODE_LENGTH = 6;

/**
 * Move the account to a new email after proving ownership with a 6-digit code (FR-02).
 */
export function ChangeEmailScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { account, requestEmailChange, verifyEmailChange } = useSession();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);

  const normalizedEmail = email.trim().toLowerCase();

  const sendCode = async () => {
    if (isSubmitting) return;
    if (!EMAIL_PATTERN.test(normalizedEmail)) return setError('Enter a valid email address.');
    if (normalizedEmail === account?.email?.toLowerCase()) return setError('That’s already your email.');

    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await requestEmailChange(normalizedEmail);
      setCode('');
      setSentAt(Date.now());
      setStep('code');
    } catch (err) {
      const authError = err instanceof AuthError ? err : toAuthError(err);
      setError(authError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirm = async (value: string) => {
    if (isSubmitting) return;
    if (value.length !== CODE_LENGTH) return setError('Enter the 6-digit code.');

    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await verifyEmailChange(normalizedEmail, value);
      setStep('done');
    } catch (err) {
      const authError = err instanceof AuthError ? err : toAuthError(err);
      setError(authError.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'done') {
    return (
      <Screen hasNativeHeader footer={<AppButton label="Done" onPress={() => router.back()} />}>
        <Reveal style={styles.done}>
          <View style={[styles.badge, { backgroundColor: colors.accentSoft }]}>
            <AppIcon name="checkCircle" size={36} color={colors.accent} />
          </View>
          <AppText variant="title" align="center">
            Email changed
          </AppText>
          <AppText variant="body" tone="secondary" align="center">
            Sign in with {normalizedEmail} from now on.
          </AppText>
        </Reveal>
      </Screen>
    );
  }

  return (
    <Screen
      hasNativeHeader
      footer={
        step === 'email' ? (
          <AppButton label="Send code" onPress={() => void sendCode()} isLoading={isSubmitting} isDisabled={isSubmitting} />
        ) : (
          <AppButton
            label="Confirm"
            onPress={() => void confirm(code)}
            isLoading={isSubmitting}
            isDisabled={isSubmitting || code.length !== CODE_LENGTH}
          />
        )
      }
    >
      {step === 'email' ? (
        <Reveal style={styles.group}>
          <View style={[styles.current, { backgroundColor: colors.surfaceMuted }]}>
            <AppText variant="caption" tone="tertiary">
              Current email
            </AppText>
            <AppText variant="bodyStrong">{account?.email}</AppText>
          </View>
          {error ? <FormAlert message={error} /> : null}
          <AppInput
            label="New email"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setError(null);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholder="name@example.com"
            helperText="We’ll send a 6-digit code there to check it’s yours."
          />
        </Reveal>
      ) : (
        <Reveal style={styles.group}>
          <AppText variant="title">Check your inbox</AppText>
          <AppText variant="body" tone="secondary">
            Enter the code we sent to {normalizedEmail}.
          </AppText>
          {notice ? <FormAlert tone="info" message={notice} /> : null}
          <OtpInput
            value={code}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
            onComplete={(value) => void confirm(value)}
            errorMessage={error}
          />
          <ResendCodeButton
            sentAt={sentAt}
            onResend={() => requestEmailChange(normalizedEmail)}
            onResult={({ error: resendError, sent }) => {
              setError(resendError);
              setNotice(sent ? 'We sent a fresh code to your new email.' : null);
            }}
          />
          <AppTextButton
            label="Use a different email"
            tone="secondary"
            isDisabled={isSubmitting}
            onPress={() => {
              setError(null);
              setNotice(null);
              setStep('email');
            }}
          />
        </Reveal>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: SPACING.lg },
  current: { gap: 2, padding: SPACING.lg, borderRadius: RADIUS.lg },
  done: { alignItems: 'center', gap: SPACING.md, paddingTop: SPACING.xxl },
  badge: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
});