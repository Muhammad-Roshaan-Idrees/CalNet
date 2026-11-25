import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppIcon, AppSegmentedControl, AppText, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { MeasurementUnits } from '@/lib/units';
import { RADIUS, SPACING, type AppearancePreference } from '@/theme';

import { NOTIFICATION_OPTIONS } from '../preferences-types';
import { usePreferences } from '../providers/preferences-provider';

const UNIT_OPTIONS: readonly { value: MeasurementUnits; label: string }[] = [
  { value: 'metric', label: 'Metric · kg, cm' },
  { value: 'imperial', label: 'Imperial · lb, ft' },
];

const APPEARANCE_OPTIONS: readonly { value: AppearancePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

/** FR-UA-02: units, appearance and notifications. Changes apply instantly and save automatically. */
export function PreferencesScreen() {
  const { colors } = useAppTheme();
  const { preferences, updatePreferences } = usePreferences();

  return (
    <Screen hasNativeHeader>
      <Reveal order={0} style={styles.section}>
        <SectionHeader title="Measurement units" description="How weights and heights appear. Your history stays unchanged." />
        <AppSegmentedControl
          options={UNIT_OPTIONS}
          selectedValue={preferences.units}
          onChange={(units) => void updatePreferences({ units })}
          accessibilityLabel="Measurement units"
        />
      </Reveal>

      <Reveal order={1} style={styles.section}>
        <SectionHeader title="Appearance" description="Use your device setting or choose a theme." />
        <View style={styles.appearanceRow}>
          {APPEARANCE_OPTIONS.map((option) => (
            <AppearanceCard
              key={option.value}
              value={option.value}
              label={option.label}
              isSelected={preferences.appearance === option.value}
              onPress={() => void updatePreferences({ appearance: option.value })}
            />
          ))}
        </View>
      </Reveal>

      <Reveal order={2} style={styles.section}>
        <SectionHeader title="Notifications" description="Choose what deserves your attention." />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {NOTIFICATION_OPTIONS.map((option, index) => (
            <View key={option.key} style={[styles.toggleRow, index > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{option.title}</AppText>
                <AppText variant="footnote" tone="secondary">
                  {option.description}
                </AppText>
              </View>
              <Switch
                value={preferences.notifications[option.key]}
                onValueChange={(isOn) => void updatePreferences({ notifications: { ...preferences.notifications, [option.key]: isOn } })}
                trackColor={{ false: colors.borderStrong, true: colors.accent }}
                thumbColor="#FFFFFF"
                accessibilityLabel={option.title}
              />
            </View>
          ))}
          <View style={[styles.toggleRow, { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Account & security</AppText>
              <AppText variant="footnote" tone="secondary">
                Always on, to protect your account
              </AppText>
            </View>
            <AppIcon name="lock" size={16} color={colors.textTertiary} />
            <Switch value disabled trackColor={{ false: colors.borderStrong, true: colors.accent }} thumbColor="#FFFFFF" accessibilityLabel="Account and security alerts, always on" />
          </View>
        </View>
        <AppText variant="footnote" tone="tertiary">
          Turning off push notifications keeps your alerts available inside CalNet.
        </AppText>
      </Reveal>
    </Screen>
  );
}

function SectionHeader({ title, description }: { title: string; description: string }) {
  return (
    <View style={styles.header}>
      <AppText variant="heading">{title}</AppText>
      <AppText variant="footnote" tone="secondary">
        {description}
      </AppText>
    </View>
  );
}

const PREVIEW = {
  light: { background: '#F7F9F8', surface: '#FFFFFF', line: '#C6D2CE' },
  dark: { background: '#061417', surface: '#12292E', line: '#29464C' },
} as const;

function AppearanceCard({
  value,
  label,
  isSelected,
  onPress,
}: {
  value: AppearancePreference;
  label: string;
  isSelected: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  const halves = value === 'system' ? [PREVIEW.light, PREVIEW.dark] : [PREVIEW[value]];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={`${label} appearance`}
      style={[styles.appearanceCard, { borderColor: isSelected ? colors.primary : colors.border, borderWidth: isSelected ? 2 : 1 }]}
    >
      <View style={styles.preview}>
        {halves.map((palette, index) => (
          <View key={index} style={[styles.previewHalf, { backgroundColor: palette.background }]}>
            <View style={[styles.previewBar, { backgroundColor: palette.surface }]} />
            <View style={[styles.previewLine, { backgroundColor: palette.line }]} />
          </View>
        ))}
      </View>
      <View style={styles.appearanceLabel}>
        <AppText variant="footnoteStrong">{label}</AppText>
        {isSelected ? <AppIcon name="checkCircle" size={16} color={colors.accent} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { gap: SPACING.md },
  header: { gap: SPACING.xs },
  flex: { flex: 1, gap: 2 },
  card: { borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: SPACING.lg },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.md },
  appearanceRow: { flexDirection: 'row', gap: SPACING.sm },
  appearanceCard: { flex: 1, borderRadius: RADIUS.lg, overflow: 'hidden' },
  preview: { height: 72, flexDirection: 'row' },
  previewHalf: { flex: 1, padding: SPACING.sm, gap: 6 },
  previewBar: { height: 16, borderRadius: 6 },
  previewLine: { height: 6, width: '60%', borderRadius: 3 },
  appearanceLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.sm },
});
