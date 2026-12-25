import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppButton, AppInput, AppText, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { useZodForm } from '@/hooks/use-zod-form';
import { SPACING } from '@/theme';

import { signInWithGoogle } from '../api/auth-api';
import { signInSchema } from '../auth-schema';
import { AuthHeader } from '../components/AuthHeader';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { OrDivider } from '../components/OrDivider';
import { toAuthError } from '../lib/auth-errors';
import { useSession } from '../providers/session-provider';

export function SignInScreen() {
  const router = useRouter();
  const { signIn } = useSession();
  const passwordRef = useRef<TextInputInstance>(null);
  const form = useZodForm(signInSchema, { email: '', password: '' });
  const [formMessage, setFormMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);
  const [isGoogleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async () => {
    const values = form.validate();
    if (!values) return;
    setFormMessage(null);
    setSubmitting(true);
    try {
      await signIn(values);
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
          <AppButton label="Sign in" onPress={handleSubmit} isLoading={isSubmitting} isDisabled={isGoogleLoading} />
          <View style={styles.switchRow}>
            <AppText variant="footnote" tone="secondary">
              New to CalNet?
            </AppText>
            <AppTextButton label="Create account" onPress={() => router.replace('/sign-up')} />
          </View>
        </>
      }
    >
      <AuthHeader title="Welcome back" subtitle="Sign in to continue." />

      <Reveal order={2} style={styles.group}>
        <GoogleSignInButton onPress={() => void handleGoogle()} isLoading={isGoogleLoading} isDisabled={isSubmitting} />
        <OrDivider />
      </Reveal>

      <Reveal order={3} style={styles.group}>
        {formMessage ? <FormAlert tone={formMessage.tone} message={formMessage.text} /> : null}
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
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <View>
          <AppInput
            ref={passwordRef}
            label="Password"
            value={form.values.password}
            onChangeText={(text) => form.setField('password', text)}
            errorMessage={form.errors.password}
            isPassword
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
          />
          <View style={styles.forgotRow}>
            <AppTextButton label="Forgot password?" onPress={() => router.push('/forgot-password')} />
          </View>
        </View>
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: SPACING.lg },
  forgotRow: { alignItems: 'flex-end', marginBottom: -SPACING.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.xs },
});