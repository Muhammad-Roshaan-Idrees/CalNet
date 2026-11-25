import { StyleSheet } from 'react-native';

import { RADIUS } from '@/theme';

/** Shared shape of the small UI cards that sit over each onboarding photo. */
export const chipStyles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg + 4,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    boxShadow: '0px 8px 28px rgba(0, 0, 0, 0.14)',
  },
});
