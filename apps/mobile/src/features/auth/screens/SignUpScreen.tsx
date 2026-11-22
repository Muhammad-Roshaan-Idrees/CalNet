import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Lock, Mail, UserRound } from 'lucide-react-native';
import { useRef, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, AppCheckbox, AppInput, AppText, AppTextButton } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { haptics } from '@/lib/haptics';
import { spacing } from '@/theme';

import { AuthHeader } from '../components/AuthHeader';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { OrDivider } from '../components/OrDivider';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import {
  PASSWORD_MIN_LENGTH,
  signUpSchema,
  type SignUpData,
  type SignUpFormValues,
} from '../sign-up-schema';

const GUTTER = spacing['2xl'];

export function SignUpScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues, unknown, SignUpData>({
    resolver: zodResolver(signUpSchema),
    mode: 'onTouched',
    // Terms start unchecked on purpose: consent must be an explicit action.
    defaultValues: { fullName: '', email: '', password: '', acceptedTerms: false as true },
  });

  const submitSignUp = handleSubmit(async (data: SignUpData) => {
    // TODO(auth): await supabase.auth.signUp({ email, password, options: { data: { full_name } } }).
    // Push (not replace) so Back returns here with the form intact to fix a typo.
    router.push({ pathname: '/verify-email', params: { email: data.email } });
  }, haptics.error);
  const handleCreateAccount = () => {
    void submitSignUp();
  };

  const handleGoogle = () => {
    // TODO(auth): Supabase Google OAuth via expo-auth-session (WBS 3.3.1.2).
  };

  const openLegalDocument = (document: 'terms' | 'privacy') =>
    router.push({ pathname: '/legal/[document]', params: { document } });

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: colors.background }]}
      // Padding on both platforms: Android runs edge-to-edge, so the window does not resize.
      behavior="padding"
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing['2xl'] },
        ]}
      >
        {/* Proximity: three groups (intro, sign-up methods, consent + action), clearly apart. */}
        <View style={styles.introGroup}>
          <AuthHeader step="Account" />

          <View style={styles.heading}>
            <AppText
              variant="4xl"
              weight="extrabold"
              style={styles.title}
              accessibilityRole="header"
            >
              Wellness made personal.
            </AppText>
            <AppText color={colors.muted} style={styles.subtitle}>
              One account for nutrition, movement and expert care.
            </AppText>
          </View>
        </View>

        <View style={styles.methodsGroup}>
          <GoogleSignInButton label="Sign up with Google" onPress={handleGoogle} />

          <OrDivider label="or continue with email" />

          <View style={styles.fields}>
            <Controller
              control={control}
              name="fullName"
              render={({ field: { ref, onChange, onBlur, value } }) => (
                <AppInput
                  ref={ref}
                  label="Full name"
                  leadingIcon={UserRound}
                  placeholder="Your full name"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.fullName?.message}
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => emailRef.current?.focus()}
                />
              )}
            />
            <Controller
              control={control}
              name="email"
              render={({ field: { ref, onChange, onBlur, value } }) => (
                <AppInput
                  ref={(instance) => {
                    ref(instance);
                    emailRef.current = instance;
                  }}
                  label="Email address"
                  leadingIcon={Mail}
                  placeholder="you@example.com"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
              )}
            />
            <Controller
              control={control}
              name="password"
              render={({ field: { ref, onChange, onBlur, value } }) => (
                <View style={styles.passwordGroup}>
                  <AppInput
                    ref={(instance) => {
                      ref(instance);
                      passwordRef.current = instance;
                    }}
                    label="Create password"
                    leadingIcon={Lock}
                    isPassword
                    placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.password?.message}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="new-password"
                    textContentType="newPassword"
                    returnKeyType="done"
                    onSubmitEditing={handleCreateAccount}
                  />
                  {!errors.password && <PasswordStrengthMeter password={value} />}
                </View>
              )}
            />
          </View>
        </View>

        <View style={styles.submitGroup}>
          <Controller
            control={control}
            name="acceptedTerms"
            render={({ field: { onChange, value } }) => (
              <AppCheckbox
                checked={value}
                onChange={onChange}
                error={errors.acceptedTerms?.message}
                accessibilityLabel="I agree to the Terms and Privacy Policy"
                label={
                  <AppText variant="sm" color={colors.muted}>
                    I agree to the{' '}
                    <AppText
                      variant="sm"
                      weight="semibold"
                      color={colors.text}
                      style={styles.link}
                      accessibilityRole="link"
                      onPress={() => openLegalDocument('terms')}
                    >
                      Terms
                    </AppText>{' '}
                    and{' '}
                    <AppText
                      variant="sm"
                      weight="semibold"
                      color={colors.text}
                      style={styles.link}
                      accessibilityRole="link"
                      onPress={() => openLegalDocument('privacy')}
                    >
                      Privacy Policy
                    </AppText>
                  </AppText>
                }
              />
            )}
          />

          <AppButton
            title="Create account"
            trailingIcon={ArrowRight}
            loading={isSubmitting}
            onPress={handleCreateAccount}
          />

          <View style={styles.footer}>
            <AppText variant="sm" color={colors.muted}>
              Already have an account?
            </AppText>
            {/* TODO(auth): route to the sign-in screen once it exists. */}
            <AppTextButton title="Sign in" role="link" onPress={() => router.replace('/')} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: GUTTER,
    gap: spacing['3xl'],
  },
  introGroup: {
    gap: spacing['2xl'],
  },
  methodsGroup: {
    gap: spacing.xl,
  },
  submitGroup: {
    gap: spacing.lg,
  },
  heading: {
    gap: spacing.sm,
  },
  title: {
    lineHeight: 42,
    letterSpacing: -0.8,
  },
  subtitle: {
    lineHeight: 24,
  },
  fields: {
    gap: spacing.lg,
  },
  passwordGroup: {
    gap: spacing.sm,
  },
  link: {
    textDecorationLine: 'underline',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
