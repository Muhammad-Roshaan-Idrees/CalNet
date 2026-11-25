/**
 * Onboarding colours (Vitalis + CalNet brand). Feature-scoped until the app theme moves
 * to Vitalis; every pair below is checked to WCAG AA (text 4.5:1, UI marks 3:1).
 */
export type OnboardingPalette = {
  background: string;
  text: string;
  textMuted: string;
  progressDone: string;
  progressTrack: string;
  skipBackground: string;
  skipBorder: string;
  photoPlaceholder: string;
  chipBackground: string;
  chipBorder: string;
  calorieText: string;
  calorieTrack: string;
  calorieFill: string;
  bookedBadge: string;
  bookedBadgeIcon: string;
  buttonBackground: string;
  buttonText: string;
};

export const LIGHT_ONBOARDING_PALETTE: OnboardingPalette = {
  background: '#F4FBF6',
  text: '#161D1A',
  textMuted: '#444846',
  progressDone: '#161D1A',
  progressTrack: '#858A87',
  skipBackground: '#FFFFFF',
  skipBorder: 'rgba(196, 199, 196, 0.7)',
  photoPlaceholder: '#E3EAE5',
  chipBackground: '#FFFFFF',
  chipBorder: 'transparent',
  calorieText: '#165BBB',
  calorieTrack: '#D8E2FF',
  calorieFill: '#5A8DEE',
  bookedBadge: '#0B3B44',
  bookedBadgeIcon: '#FFFFFF',
  buttonBackground: '#000000',
  buttonText: '#FFFFFF',
};

export const DARK_ONBOARDING_PALETTE: OnboardingPalette = {
  background: '#0E1512',
  text: '#DDE4DF',
  textMuted: '#C4C7C4',
  progressDone: '#DDE4DF',
  progressTrack: '#6B736F',
  skipBackground: '#1A211E',
  skipBorder: 'rgba(255, 255, 255, 0.14)',
  photoPlaceholder: '#252B28',
  chipBackground: '#1A211E',
  chipBorder: 'rgba(255, 255, 255, 0.10)',
  calorieText: '#ADC6FF',
  calorieTrack: 'rgba(173, 198, 255, 0.20)',
  calorieFill: '#ADC6FF',
  bookedBadge: '#2BBF6E',
  bookedBadgeIcon: '#0E1512',
  buttonBackground: '#F4FBF6',
  buttonText: '#0E1512',
};

/** The live-workout chip is dark in both themes, like the in-app workout tracker. */
export const WORKOUT_CHIP_COLORS = {
  background: '#181A19',
  label: '#C4C7C4',
  value: '#F4FBF6',
  accent: '#C8F135',
} as const;
