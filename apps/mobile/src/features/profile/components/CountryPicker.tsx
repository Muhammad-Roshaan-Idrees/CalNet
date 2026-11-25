import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, AppIconButton, AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SCREEN_GUTTER, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/theme';

import { COUNTRIES } from '../data/countries';

type CountryPickerProps = {
  value: string;
  onChange: (country: string) => void;
  errorMessage?: string;
};

/** A field that opens a searchable country list. */
export function CountryPicker({ value, onChange, errorMessage }: CountryPickerProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [isOpen, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const text = query.trim().toLowerCase();
    return text ? COUNTRIES.filter((country) => country.toLowerCase().includes(text)) : COUNTRIES;
  }, [query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <View style={styles.field}>
      <AppText variant="footnoteStrong" tone="secondary">
        Country
      </AppText>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Country, ${value || 'not chosen'}`}
        style={[
          styles.trigger,
          { backgroundColor: colors.surface, borderColor: errorMessage ? colors.danger : colors.border },
        ]}
      >
        <AppText variant="body" tone={value ? 'primary' : 'tertiary'} style={styles.flex}>
          {value || 'Choose your country'}
        </AppText>
        <AppIcon name="chevronDown" size={18} color={colors.textSecondary} />
      </Pressable>
      {errorMessage ? (
        <AppText variant="footnote" tone="danger">
          {errorMessage}
        </AppText>
      ) : null}

      <Modal visible={isOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <View style={[styles.sheet, { backgroundColor: colors.background, paddingTop: insets.top > 30 ? SPACING.md : insets.top + SPACING.md }]}>
          <View style={styles.sheetHeader}>
            <AppText variant="title">Country</AppText>
            <AppIconButton icon="close" accessibilityLabel="Close" onPress={close} />
          </View>
          <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AppIcon name="search" size={18} color={colors.textTertiary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor={colors.textTertiary}
              autoFocus
              autoCorrect={false}
              style={[styles.searchInput, TYPOGRAPHY.body, { color: colors.textPrimary }]}
              accessibilityLabel="Search countries"
            />
          </View>
          <FlatList
            data={results}
            keyExtractor={(country) => country}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: insets.bottom + SPACING.xl }}
            renderItem={({ item }) => {
              const isSelected = item === value;
              return (
                <Pressable
                  onPress={() => {
                    onChange(item);
                    close();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={({ pressed }) => [styles.option, { backgroundColor: pressed ? colors.surfaceMuted : 'transparent' }]}
                >
                  <AppText variant={isSelected ? 'bodyStrong' : 'body'} style={styles.flex}>
                    {item}
                  </AppText>
                  {isSelected ? <AppIcon name="check" size={18} color={colors.accent} /> : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <AppText variant="body" tone="secondary" align="center" style={styles.empty}>
                No country matches “{query}”.
              </AppText>
            }
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: SPACING.sm },
  flex: { flex: 1 },
  trigger: {
    minHeight: TOUCH_TARGET.primary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  sheet: { flex: 1, paddingHorizontal: SCREEN_GUTTER, gap: SPACING.md },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    minHeight: TOUCH_TARGET.minimum,
  },
  searchInput: { flex: 1, paddingVertical: SPACING.sm, outlineStyle: 'none' } as object,
  option: {
    minHeight: TOUCH_TARGET.minimum + 4,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  empty: { marginTop: SPACING.xl },
});
