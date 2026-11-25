import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppInput, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { useZodForm } from '@/hooks/use-zod-form';
import { SPACING } from '@/theme';

import { emailOnlySchema, normalizeEmail, OTP_LENGTH } from '../auth-schema';
import { AuthHeader } from '../components/AuthHeader';
import { OtpInput } from '../components/OtpInput';
import { ResendCodeButton } from '../components/ResendCodeButton';
import { toAuthError } from '../lib/auth-errors';
import { useSession } from '../providers/session-provider';

type Step = { name: 'email' } | { name: 'code'; email: string; sentAt: number };

/**
 * Forgotten password, step 1 and 2: ask for the email, then the 6-digit code. A correct
 * code opens "Set a new password" (step 3, its own protected screen).
 */
export function ForgotPasswordScreen() {
  const { requestPasswordReset, verifyResetCode } = useSession();
  const [step, setStep] = useState<Step>({ name: 'email' });
  const form = useZodForm(emailOnlySchema, { email: '' });
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [isBusy, setBusy] = useState(false);

  const sendCode = async () => {
    const values = form.validate();
    if (!values) return;
    setError(null);
    setBusy(true);
    try {
      const email = normalizeEmail(values.email);
      await requestPasswordReset(email);
      setCode('');
      setNotice(null);
      setStep({ name: 'code', email, sentAt: Date.now() });
    } catch (caught) {
      setError(toAuthError(caught).message);
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (value: string) => {
    if (step.name !== 'code' || value.length !== OTP_LENGTH || isBusy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      // On success the protected "new password" screen takes over.
      await verifyResetCode(step.email, value);
    } catch (caught) {
      setError(toAuthError(caught).message);
      setErrorKey((key) => key + 1);
      setCode('');
      setBusy(false);
    }
  };

  if (step.name === 'email') {
    return (
      <Screen hasNativeHeader footer={<AppButton label="Send code" onPress={sendCode} isLoading={isBusy} />}>
        <AuthHeader icon="lock" title="Reset password" subtitle={`We’ll email you a ${OTP_LENGTH}-digit code.`} />
        <Reveal order={2} style={styles.group}>
          {error ? <FormAlert message={error} /> : null}
          <AppInput
            label="Email"
            value={form.values.email}
            onChangeText={(text) => form.setField('email', text)}
            errorMessage={form.errors.email}
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            autoFocus
            returnKeyType="send"
            onSubmitEditing={sendCode}
          />
        </Reveal>
      </Screen>
    );
  }

  return (
    <Screen
      hasNativeHeader
      footer={
        <>
          <AppButton
            label="Continue"
            onPress={() => void verifyCode(code)}
            isLoading={isBusy}
            isDisabled={code.length !== OTP_LENGTH}
          />
          <View style={styles.center}>
            <AppTextButton
              label="Change email"
              tone="secondary"
              onPress={() => {
                setError(null);
                setStep({ name: 'email' });
              }}
            />
          </View>
        </>
      }
    >
      <AuthHeader
        key="code"
        icon="mail"
        title="Enter code"
        subtitle={`If ${step.email} has an account, a code is on its way.`}
      />
      <Reveal order={2} style={styles.group}>
        <OtpInput
          value={code}
          onChange={(next) => {
            setCode(next);
            if (error) setError(null);
          }}
          onComplete={(value) => void verifyCode(value)}
          errorMessage={error}
          errorKey={errorKey}
          isDisabled={isBusy}
        />
        {notice ? <FormAlert tone="success" message={notice} /> : null}
        <ResendCodeButton
          sentAt={step.sentAt}
          onResend={() => requestPasswordReset(step.email)}
          onResult={({ error: resendError, sent }) => {
            if (resendError) setError(resendError);
            setNotice(sent ? 'A new code is on its way.' : null);
          }}
        />
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: SPACING.lg },
  center: { alignItems: 'center' },
});
