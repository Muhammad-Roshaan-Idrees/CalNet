import Constants from 'expo-constants';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppButton, AppCard, AppIcon, AppSegmentedControl, AppText, FormAlert, ListRow, Reveal, Screen, SectionHeader } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING, TYPOGRAPHY } from '@/theme';

const SUPPORT_EMAIL = 'support@calnet.tech';
const SITE = 'https://calnet.tech';

const QUESTIONS = [
  {
    question: 'How is my calorie target worked out?',
    answer: 'From your age, sex, height, weight and activity, using the Mifflin–St Jeor equation, then adjusted for your goal. Change any of these in Body & goals.',
  },
  {
    question: 'Does CalNet work without internet?',
    answer: 'Yes. Everything you log is saved on your phone first and synced when you’re back online.',
  },
  {
    question: 'A food I eat isn’t in the list',
    answer: 'Create it in Nutrition → My foods. It appears in search next to the catalogue, and only you can see it.',
  },
  {
    question: 'How do I delete my account?',
    answer: 'Profile → Delete account. Your profile, history and photo are removed.',
  },
] as const;

type FeedbackType = 'idea' | 'problem' | 'other';
const FEEDBACK_TYPES: readonly { value: FeedbackType; label: string }[] = [
  { value: 'idea', label: 'Idea' },
  { value: 'problem', label: 'Problem' },
  { value: 'other', label: 'Other' },
];

/** Answers, a way to reach us, and the legal pages. */
export function HelpScreen() {
  const { colors } = useAppTheme();
  const [openQuestion, setOpenQuestion] = useState<number | null>(0);
  const [type, setType] = useState<FeedbackType>('idea');
  const [message, setMessage] = useState('');
  const [isSent, setSent] = useState(false);

  return (
    <Screen hasNativeHeader>
      <Reveal order={0} style={styles.group}>
        <SectionHeader title="Common questions" />
        <View style={[styles.faq, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {QUESTIONS.map((item, index) => {
            const isOpen = openQuestion === index;
            return (
              <View key={item.question} style={index > 0 ? [styles.divider, { borderTopColor: colors.border }] : null}>
                <Pressable
                  onPress={() => setOpenQuestion(isOpen ? null : index)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  style={styles.question}
                >
                  <AppText variant="bodyStrong" style={styles.flex}>
                    {item.question}
                  </AppText>
                  <AppIcon name={isOpen ? 'minus' : 'add'} size={18} color={colors.accent} />
                </Pressable>
                {isOpen ? (
                  <AppText variant="callout" tone="secondary" style={styles.answer}>
                    {item.answer}
                  </AppText>
                ) : null}
              </View>
            );
          })}
        </View>
      </Reveal>

      <Reveal order={1} style={styles.group}>
        <SectionHeader title="Send feedback" />
        {isSent ? (
          <FormAlert tone="success" message="Thank you. It went straight to the team." />
        ) : (
          <>
            <AppSegmentedControl options={FEEDBACK_TYPES} selectedValue={type} onChange={setType} accessibilityLabel="Feedback type" />
            <TextInput
              value={message}
              onChangeText={setMessage}
              multiline
              placeholder="What would make CalNet better for you?"
              placeholderTextColor={colors.textTertiary}
              accessibilityLabel="Your feedback"
              style={[TYPOGRAPHY.body, styles.input, { color: colors.textPrimary, backgroundColor: colors.surface, borderColor: colors.border }]}
            />
            <AppButton label="Send" isDisabled={message.trim().length < 5} onPress={() => setSent(true)} />
          </>
        )}
      </Reveal>

      <Reveal order={2}>
        <AppCard isList>
          <ListRow title="Email support" subtitle={SUPPORT_EMAIL} leadingIcon="mail" onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
          <ListRow title="Privacy policy" leadingIcon="lock" trailing={<AppIcon name="external" size={18} color={colors.textTertiary} />} onPress={() => void Linking.openURL(`${SITE}/privacy`)} />
          <ListRow title="Terms of use" leadingIcon="info" trailing={<AppIcon name="external" size={18} color={colors.textTertiary} />} onPress={() => void Linking.openURL(`${SITE}/terms`)} />
        </AppCard>
      </Reveal>
      <AppText variant="caption" tone="tertiary" align="center">
        CalNet {Constants.expoConfig?.version ?? ''}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: SPACING.md },
  faq: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: SPACING.lg },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  question: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 56 },
  answer: { paddingBottom: SPACING.lg },
  input: { minHeight: 120, padding: SPACING.lg, borderRadius: RADIUS.lg, borderWidth: 1, textAlignVertical: 'top' },
});
