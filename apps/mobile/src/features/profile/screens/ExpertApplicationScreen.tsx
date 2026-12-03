import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppInput, AppStepper, AppText, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { createId } from '@/lib/mock-network';
import { RADIUS, SPACING } from '@/theme';

type Profession = 'nutritionist' | 'trainer' | 'both';

const PROFESSIONS: readonly { value: Profession; label: string; text: string }[] = [
  { value: 'nutritionist', label: 'Nutritionist or dietitian', text: 'Diet plans, conditions, weight' },
  { value: 'trainer', label: 'Fitness trainer', text: 'Strength, mobility, programs' },
  { value: 'both', label: 'Both', text: 'Food and training together' },
];
const SPECIALIZATIONS = ['Weight loss', 'Diabetes', 'Sports nutrition', 'PCOS', 'Strength', 'Rehab', 'Pregnancy', 'Kids'] as const;

type Document = { id: string; name: string };
type Status = 'form' | 'review';

/** Apply for Expert status from your own account, and follow the review (FR 86–90). */
export function ExpertApplicationScreen() {
  const { colors } = useAppTheme();
  const [status, setStatus] = useState<Status>('form');
  const [profession, setProfession] = useState<Profession>('nutritionist');
  const [qualification, setQualification] = useState('');
  const [years, setYears] = useState(3);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addDocument = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (result.canceled) return;
    const asset = result.assets[0];
    setDocuments((current) => [...current, { id: createId('doc'), name: asset.fileName ?? `Document ${current.length + 1}` }]);
  };

  const submit = () => {
    if (qualification.trim().length < 3) return setError('Add your main qualification.');
    if (specializations.length === 0) return setError('Pick at least one specialization.');
    if (documents.length === 0) return setError('Add a photo of your degree or certificate.');
    setError(null);
    setStatus('review');
  };

  if (status === 'review') {
    return (
      <Screen hasNativeHeader>
        <Reveal order={0} style={[styles.status, { backgroundColor: colors.hero }]}>
          <View style={[styles.statusIcon, { backgroundColor: colors.heroSurface }]}>
            <AppIcon name="history" size={26} color={colors.heroAccent} />
          </View>
          <AppText variant="title" style={{ color: colors.onHero }}>
            Under review
          </AppText>
          <AppText variant="callout" style={{ color: colors.onHeroMuted }}>
            Our team checks every application by hand, usually within 3 working days. We’ll notify you either way.
          </AppText>
        </Reveal>
        <Reveal order={1} style={styles.steps}>
          <Step label="Application sent" detail="Today" state="done" />
          <Step label="Documents checked" detail="In progress" state="current" />
          <Step label="Decision" detail="If anything is missing, you can fix it and send it again" state="next" isLast />
        </Reveal>
        <AppTextButton label="Withdraw application" tone="danger" onPress={() => setStatus('form')} />
      </Screen>
    );
  }

  return (
    <Screen hasNativeHeader footer={<AppButton label="Send application" onPress={submit} />}>
      <Reveal order={0}>
        <AppText variant="body" tone="secondary">
          Experts give paid video consultations in CalNet. Only verified professionals are approved.
        </AppText>
      </Reveal>
      {error ? <FormAlert message={error} /> : null}

      <Reveal order={1} style={styles.group}>
        <AppText variant="heading">What do you do?</AppText>
        {PROFESSIONS.map((option) => {
          const isSelected = option.value === profession;
          return (
            <Pressable
              key={option.value}
              onPress={() => setProfession(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              style={[styles.option, { backgroundColor: isSelected ? colors.primarySoft : colors.surface, borderColor: isSelected ? colors.primary : colors.border }]}
            >
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{option.label}</AppText>
                <AppText variant="footnote" tone="secondary">
                  {option.text}
                </AppText>
              </View>
              <View style={[styles.radio, { borderColor: isSelected ? colors.primary : colors.borderStrong }]}>
                {isSelected ? <View style={[styles.radioDot, { backgroundColor: colors.primary }]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </Reveal>

      <Reveal order={2} style={styles.group}>
        <AppInput label="Main qualification" value={qualification} onChangeText={setQualification} placeholder="BS Human Nutrition, University of Lahore" />
        <View style={styles.row}>
          <AppText variant="bodyStrong">Years of experience</AppText>
          <AppStepper label="years of experience" value={years} minimum={0} maximum={50} onChange={setYears} />
        </View>
      </Reveal>

      <Reveal order={3} style={styles.group}>
        <AppText variant="heading">Specializations</AppText>
        <View style={styles.tags}>
          {SPECIALIZATIONS.map((tag) => {
            const isOn = specializations.includes(tag);
            return (
              <Pressable
                key={tag}
                onPress={() => setSpecializations((current) => (isOn ? current.filter((item) => item !== tag) : [...current, tag]))}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isOn }}
                style={[styles.tag, { backgroundColor: isOn ? colors.primary : colors.surfaceMuted }]}
              >
                <AppText variant="footnoteStrong" style={{ color: isOn ? colors.onPrimary : colors.textSecondary }}>
                  {tag}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Reveal>

      <Reveal order={4} style={styles.group}>
        <AppText variant="heading">Documents</AppText>
        {documents.map((document) => (
          <View key={document.id} style={[styles.document, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AppIcon name="image" color={colors.accent} />
            <AppText variant="body" style={styles.flex} numberOfLines={1}>
              {document.name}
            </AppText>
            <AppTextButton label="Remove" tone="secondary" onPress={() => setDocuments((current) => current.filter((item) => item.id !== document.id))} />
          </View>
        ))}
        <Pressable
          onPress={() => void addDocument()}
          accessibilityRole="button"
          style={({ pressed }) => [styles.upload, { borderColor: colors.borderStrong, opacity: pressed ? 0.6 : 1 }]}
        >
          <AppIcon name="upload" size={26} color={colors.accent} />
          <AppText variant="bodyStrong" tone="brand">
            Add degree or certificate
          </AppText>
          <AppText variant="footnote" tone="tertiary">
            Clear photos, JPG or PNG
          </AppText>
        </Pressable>
      </Reveal>
    </Screen>
  );
}

function Step({ label, detail, state, isLast = false }: { label: string; detail: string; state: 'done' | 'current' | 'next'; isLast?: boolean }) {
  const { colors } = useAppTheme();
  const color = state === 'next' ? colors.borderStrong : colors.accent;
  return (
    <View style={styles.step}>
      <View style={styles.rail}>
        <View style={[styles.node, { borderColor: color, backgroundColor: state === 'done' ? color : colors.background }]}>
          {state === 'done' ? <AppIcon name="check" size={12} color={colors.surface} /> : null}
        </View>
        {isLast ? null : <View style={[styles.line, { backgroundColor: colors.border }]} />}
      </View>
      <View style={styles.stepText}>
        <AppText variant="bodyStrong" tone={state === 'next' ? 'tertiary' : 'primary'}>
          {label}
        </AppText>
        <AppText variant="footnote" tone="secondary">
          {detail}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: SPACING.md },
  option: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.lg, borderWidth: 1.5 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  tag: { height: 40, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.pill, justifyContent: 'center' },
  document: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingLeft: SPACING.lg, borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth },
  upload: { alignItems: 'center', gap: SPACING.xs, paddingVertical: SPACING.xl, borderRadius: RADIUS.xl, borderWidth: 1.5, borderStyle: 'dashed' },
  status: { gap: SPACING.sm, padding: SPACING.xl, borderRadius: 28 },
  statusIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.xs },
  steps: { paddingTop: SPACING.sm },
  step: { flexDirection: 'row', gap: SPACING.md },
  rail: { alignItems: 'center', width: 22 },
  node: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  line: { flex: 1, width: 2, marginVertical: SPACING.xs },
  stepText: { flex: 1, paddingBottom: SPACING.xl, gap: 2 },
});
