import { router, useCanGoBack, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Mail, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, AppText, AppTextButton } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { haptics } from '@/lib/haptics';
import { motion, radius, spacing } from '@/theme';

import { AuthHeader } from '../components/AuthHeader';
import { formatCountdown, useResendCooldown } from '../use-resend-cooldown';

/** WBS 3.3.2.3: verification links expire after 15 minutes. */
const LINK_EXPIRY_MINUTES = 15;
const RESEND_COOLDOWN_SECONDS = 60;
const GUTTER = spacing['2xl'];

export function VerifyEmailScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { email } = useLocalSearchParams<{ email?: string }>();
  const { secondsLeft, canResend, restart } = useResendCooldown(RESEND_COOLDOWN_SECONDS);
  const canGoBack = useCanGoBack();
  const [isChecking, setIsChecking] = useState(false);
  const [hasResent, setHasResent] = useState(false);
  const envelopeLift = useSharedValue(0);
  const envelopeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(envelopeLift.value, [0, 1], [0, -10]) },
      { rotate: `${interpolate(envelopeLift.value, [0, 1], [0, -8])}deg` },
    ],
  }));

  const handleVerified = async () => {
    setIsChecking(true);
    // TODO(auth): refresh the Supabase session and check `email_confirmed_at`.
    // If not confirmed yet, show "We couldn't confirm it yet. Open the link, then try again."
    setIsChecking(false);
    router.replace('/profile-setup');
  };

  const handleResend = () => {
    if (!canResend) return;
    // TODO(auth): await supabase.auth.resend({ type: 'signup', email }) (WBS 3.3.2.4).
    restart();
    setHasResent(true);
    haptics.success();
    // The envelope lifts off and settles: the new link has gone out.
    envelopeLift.set(
      withSequence(
        withTiming(1, { duration: motion.duration.state, easing: motion.easeOut }),
        withTiming(0, { duration: motion.duration.state * 1.5, easing: motion.easeOut }),
      ),
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing['2xl'] },
        ]}
      >
        <AuthHeader step="Verify" />

        <View style={styles.body}>
          <View style={[styles.iconWell, { backgroundColor: colors.accentSoft }]} aria-hidden>
            <Animated.View style={envelopeStyle}>
              <Mail size={40} color={colors.primary} strokeWidth={1.75} />
            </Animated.View>
          </View>

          <View style={styles.heading}>
            <AppText
              variant="4xl"
              weight="extrabold"
              align="center"
              style={styles.title}
              accessibilityRole="header"
            >
              Verify your email
            </AppText>
            <AppText align="center" color={colors.muted} style={styles.message}>
              We sent a link to{' '}
              <AppText weight="semibold" color={colors.text}>
                {email || 'your email'}
              </AppText>
              . It expires in {LINK_EXPIRY_MINUTES} minutes.
            </AppText>
            <AppTextButton
              title="Wrong email? Change it"
              role="link"
              onPress={() => (canGoBack ? router.back() : router.replace('/sign-up'))}
            />
          </View>

          <View style={[styles.note, { backgroundColor: colors.soft, borderColor: colors.border }]}>
            <ShieldCheck size={20} color={colors.primary} />
            <AppText variant="sm" color={colors.muted} style={styles.noteText}>
              Only the most recent link works. If it hasn’t arrived, check your spam folder.
            </AppText>
          </View>

          {/* Proximity: the primary action and its fallback (resend) read as one group. */}
          <View style={styles.actionGroup}>
            <AppButton
              title="I’ve verified my email"
              trailingIcon={ArrowRight}
              loading={isChecking}
              onPress={handleVerified}
            />

            <View style={styles.resend} accessibilityLiveRegion="polite">
              {hasResent && !canResend ? (
                <AppText variant="sm" color={colors.muted} align="center">
                  New link sent. You can resend again in {formatCountdown(secondsLeft)}.
                </AppText>
              ) : (
                <View style={styles.resendRow}>
                  <AppText variant="sm" color={colors.muted}>
                    Didn’t get it?
                  </AppText>
                  <AppTextButton
                    title={canResend ? 'Resend email' : `Resend in ${formatCountdown(secondsLeft)}`}
                    tone={canResend ? 'primary' : 'muted'}
                    disabled={!canResend}
                    onPress={handleResend}
                  />
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: GUTTER,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'stretch',
    gap: spacing['2xl'],
    paddingVertical: spacing['3xl'],
  },
  iconWell: {
    width: 96,
    height: 96,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  heading: {
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    lineHeight: 42,
    letterSpacing: -0.8,
  },
  message: {
    lineHeight: 24,
    maxWidth: 320,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  noteText: {
    flex: 1,
    lineHeight: 20,
  },
  actionGroup: {
    gap: spacing.xs,
  },
  resend: {
    minHeight: 44,
    justifyContent: 'center',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
