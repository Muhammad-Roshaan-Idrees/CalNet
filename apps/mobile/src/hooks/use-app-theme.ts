import { useColorScheme } from '@/hooks/use-color-scheme';

import { DARK_COLORS, LIGHT_COLORS, type ColorTokens } from '@/theme';

export type AppTheme = {
  colors: ColorTokens;
  isDark: boolean;
};

export function useAppTheme(): AppTheme {
  const isDark = useColorScheme() === 'dark';
  return { colors: isDark ? DARK_COLORS : LIGHT_COLORS, isDark };
}
