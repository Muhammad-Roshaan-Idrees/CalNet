import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppButton, AppCheckbox, AppInput, AppText, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { useZodForm } from '@/hooks/use-zod-form';
import { SPACING } from '@/theme';

import { signInWithGoogle } from '../api/auth-api';
import { signUpSchema } from '../auth-schema';
import { AuthHeader } from '../components/AuthHeader';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { OrDivider } from '../components/OrDivider';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { toAuthError } from '../lib/auth-errors';
import { useSession } from '../providers/session-provider';

export function SignUpScreen() {
  const router = useRouter();
  const { signUp } = useSession();
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const form = useZodForm(signUpSchema, { fullName: '', email: '', password: '', hasAcceptedTerms: false });
  const [formMessage, setFormMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);
  const [isGoogleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async () => {
    const values = form.validate();
    if (!values) return;
    setFormMessage(null);
    setSubmitting(true);
    try {
      await signUp(values);
    } catch (error) {
      setFormMessage({ tone: 'error', text: toAuthError(error).message });
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setFormMessage(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      setFormMessage({ tone: 'error', text: toAuthError(error).message });
      setGoogleLoading(false);
    }
  };

  return (
    <Screen
      hasNativeHeader
      footer={
        <>
          <AppButton label="Create account" onPress={handleSubmit} isLoading={isSubmitting} isDisabled={isGoogleLoading} />
          <View style={styles.switchRow}>
            <AppText variant="footnote" tone="secondary">
              Have an account?
            </AppText>
            <AppTextButton label="Sign in" onPress={() => router.replace('/sign-in')} />
          </View>
        </>
      }
    >
      <AuthHeader title="Create your account" subtitle="It takes less than a minute." />

      <Reveal order={2} style={styles.group}>
        <GoogleSignInButton onPress={() => void handleGoogle()} isLoading={isGoogleLoading} isDisabled={isSubmitting} />
        <OrDivider />
      </Reveal>

      <Reveal order={3} style={styles.group}>
        {formMessage ? <FormAlert tone={formMessage.tone} message={formMessage.text} /> : null}
        <AppInput
          label="Full name"
          value={form.values.fullName}
          onChangeText={(text) => form.setField('fullName', text)}
          errorMessage={form.errors.fullName}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
        <AppInput
          ref={emailRef}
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
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <View style={styles.passwordGroup}>
          <AppInput
            ref={passwordRef}
            label="Password"
            value={form.values.password}
            onChangeText={(text) => form.setField('password', text)}
            errorMessage={form.errors.password}
            isPassword
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
          />
          <PasswordStrengthMeter password={form.values.password} />
        </View>
        <AppCheckbox
          isChecked={form.values.hasAcceptedTerms}
          onChange={(isChecked) => form.setField('hasAcceptedTerms', isChecked)}
          accessibilityLabel="I agree to the Terms and Privacy Policy"
          errorMessage={form.errors.hasAcceptedTerms}
        >
          <AppText variant="footnote" tone="secondary">
            I agree to the <AppText variant="footnoteStrong">Terms</AppText> and{' '}
            <AppText variant="footnoteStrong">Privacy Policy</AppText>.
          </AppText>
        </AppCheckbox>
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: SPACING.lg },
  passwordGroup: { gap: SPACING.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.xs },
});