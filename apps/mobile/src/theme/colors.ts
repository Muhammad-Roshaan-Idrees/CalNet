/**
 * CalNet colour tokens — "Forest & Sage".
 * Components read these through `useAppTheme()`; never hard-code hex values in a screen.
 */
export type ColorTokens = {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  primarySoft: string;
  onPrimarySoft: string;
  accent: string;
  /** Fill for progress rings and bars (primary in light mode, mint in dark mode for contrast). */
  progress: string;
  progressTrack: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  success: string;
  protein: string;
  carbs: string;
  fat: string;
  scrim: string;
};

export const LIGHT_COLORS: ColorTokens = {
  background: '#F7F7F0',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF0E6',
  border: '#E1E4D8',
  borderStrong: '#C9CEC0',
  textPrimary: '#14231D',
  textSecondary: '#55645C',
  textTertiary: '#77847C',
  primary: '#174C3C',
  primaryPressed: '#0F3A2D',
  onPrimary: '#FFFFFF',
  primarySoft: '#DDEAE1',
  onPrimarySoft: '#174C3C',
  accent: '#77D9AD',
  progress: '#174C3C',
  progressTrack: '#E3E7DC',
  danger: '#B3261E',
  dangerSoft: '#F9E1DE',
  warning: '#8A5300',
  warningSoft: '#F8EBD3',
  success: '#2E7D5B',
  protein: '#2F6DA3',
  carbs: '#A8640F',
  fat: '#A4463C',
  scrim: 'rgba(10, 20, 16, 0.45)',
};

export const DARK_COLORS: ColorTokens = {
  background: '#101A16',
  surface: '#17241F',
  surfaceMuted: '#1F2E28',
  border: '#263832',
  borderStrong: '#36493F',
  textPrimary: '#EEF3EF',
  textSecondary: '#A9B8AF',
  textTertiary: '#8A9A91',
  primary: '#A8BFA9',
  primaryPressed: '#95AF97',
  onPrimary: '#0E1A15',
  primarySoft: '#23362E',
  onPrimarySoft: '#CFE0D1',
  accent: '#77D9AD',
  progress: '#77D9AD',
  progressTrack: '#263832',
  danger: '#F2B8B5',
  dangerSoft: '#3A2220',
  warning: '#E9C07A',
  warningSoft: '#3A2F1C',
  success: '#77D9AD',
  protein: '#8DB8E0',
  carbs: '#E4AE6B',
  fat: '#E59A90',
  scrim: 'rgba(0, 0, 0, 0.6)',
};
