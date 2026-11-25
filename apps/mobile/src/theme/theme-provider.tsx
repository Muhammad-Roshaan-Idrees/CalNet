import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SystemUI from 'expo-system-ui';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance as NativeAppearance } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

import { DARK_COLORS, LIGHT_COLORS, type ColorTokens } from './colors';

/** What the user picked in settings. */
export type AppearancePreference = 'light' | 'dark' | 'system';

/** First launch is always light; the user can switch to dark or follow the device. */
export const DEFAULT_APPEARANCE: AppearancePreference = 'light';

const APPEARANCE_STORAGE_KEY = 'calnet:appearance:v1';
const APPEARANCE_VALUES: readonly AppearancePreference[] = ['light', 'dark', 'system'];

export type AppTheme = {
  colors: ColorTokens;
  isDark: boolean;
  appearance: AppearancePreference;
  setAppearance: (appearance: AppearancePreference) => void;
  /** False until the saved preference has been read (the splash covers this). */
  isReady: boolean;
};

const ThemeContext = createContext<AppTheme | null>(null);

/**
 * The single source of truth for colours across the app. Every component reads it through
 * `useAppTheme()`, so a change here re-themes every screen at once.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearanceState] = useState<AppearancePreference>(DEFAULT_APPEARANCE);
  const [isReady, setReady] = useState(false);
  const systemScheme = useColorScheme();

  useEffect(() => {
    let isMounted = true;
    readAppearance().then((saved) => {
      if (!isMounted) return;
      if (saved) setAppearanceState(saved);
      setReady(true);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Native UI (keyboard, alerts, pickers) follows the same choice. 'auto' hands control back to the device.
  useEffect(() => {
    NativeAppearance.setColorScheme?.(appearance === 'system' ? 'auto' : appearance);
  }, [appearance]);

  const isDark = appearance === 'dark' || (appearance === 'system' && systemScheme === 'dark');
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  // The root view behind every screen, so transitions never flash the wrong colour.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  const setAppearance = useCallback((next: AppearancePreference) => {
    setAppearanceState(next);
    void saveAppearance(next);
  }, []);

  const value = useMemo<AppTheme>(
    () => ({ colors, isDark, appearance, setAppearance, isReady }),
    [colors, isDark, appearance, setAppearance, isReady],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useAppTheme(): AppTheme {
  const theme = use(ThemeContext);
  if (!theme) throw new Error('useAppTheme must be used inside <ThemeProvider>.');
  return theme;
}

async function readAppearance(): Promise<AppearancePreference | null> {
  try {
    const saved = await AsyncStorage.getItem(APPEARANCE_STORAGE_KEY);
    return APPEARANCE_VALUES.find((option) => option === saved) ?? null;
  } catch {
    return null;
  }
}

async function saveAppearance(appearance: AppearancePreference): Promise<void> {
  try {
    await AsyncStorage.setItem(APPEARANCE_STORAGE_KEY, appearance);
  } catch {
    // Non-critical: the choice still applies for this session.
  }
}
