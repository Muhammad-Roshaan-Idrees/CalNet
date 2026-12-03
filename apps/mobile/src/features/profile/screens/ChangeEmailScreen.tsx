import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppInput, AppText, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { OtpInput } from '@/features/auth/components/OtpInput';
import { useSession } from '@/features/auth/providers/session-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

type Step = 'email' | 'code' | 'done';

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CODE_LENGTH = 6;

/**
 * Move the account to a new email after proving it's yours (FR-12). UI prototype: the code
 * step accepts any six digits until the backend sends real ones.
 */
export function ChangeEmailScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { account } = useSession();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const sendCode = () => {
    const next = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(next)) return setError('Enter a valid email address.');
    if (next === account?.email) return setError('That’s already your email.');
    setError(null);
    setStep('code');
  };

  const confirm = (value: string) => {
    if (value.length !== CODE_LENGTH) return setError('Enter the 6-digit code.');
    setError(null);
    setStep('done');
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
            Sign in with {email.trim().toLowerCase()} from now on. We’ve let your old address know, in case this wasn’t you.
          </AppText>
        </Reveal>
      </Screen>
    );
  }

  return (
    <Screen
      hasNativeHeader
      footer={step === 'email' ? <AppButton label="Send code" onPress={sendCode} /> : <AppButton label="Confirm" onPress={() => confirm(code)} />}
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
            Enter the code we sent to {email.trim().toLowerCase()}.
          </AppText>
          <OtpInput
            value={code}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
            onComplete={confirm}
            errorMessage={error}
          />
          <AppTextButton label="Use a different email" tone="secondary" onPress={() => setStep('email')} />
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
