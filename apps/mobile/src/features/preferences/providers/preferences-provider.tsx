import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useSession } from '@/features/auth/providers/session-provider';
import type { CommitResult } from '@/lib/offline/sync-engine';
import { useAppTheme } from '@/theme';

import { loadPreferences, readCachedPreferences, savePreferences } from '../api/preferences-api';
import { DEFAULT_PREFERENCES, type Preferences } from '../preferences-types';

type PreferencesContextValue = {
  preferences: Preferences;
  updatePreferences: (changes: Partial<Preferences>) => Promise<CommitResult | null>;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

/**
 * The signed-in user's settings. Appearance is applied through the theme straight away;
 * everything is saved on the phone first and synced to Supabase when possible.
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { account } = useSession();
  const { appearance, setAppearance } = useAppTheme();
  const userId = account?.id ?? null;
  /** Loaded preferences, tagged with their owner so a different user never sees them. */
  const [loaded, setLoaded] = useState<{ userId: string; preferences: Preferences } | null>(null);
  const stored = loaded && loaded.userId === userId ? loaded.preferences : DEFAULT_PREFERENCES;

  useEffect(() => {
    if (!userId) return;
    let isActive = true;
    void (async () => {
      const cached = await readCachedPreferences(userId);
      if (cached && isActive) setLoaded({ userId, preferences: cached });
      const fresh = await loadPreferences(userId).catch(() => null);
      if (!fresh || !isActive) return;
      setLoaded({ userId, preferences: fresh });
      // First sign-in on this phone: bring the appearance chosen on another device.
      if (!cached) setAppearance(fresh.appearance);
    })();
    return () => {
      isActive = false;
    };
  }, [userId, setAppearance]);

  // The theme is the source of truth for appearance on this device.
  const preferences = useMemo<Preferences>(() => ({ ...stored, appearance }), [stored, appearance]);

  const updatePreferences = useCallback(
    async (changes: Partial<Preferences>) => {
      if (changes.appearance) setAppearance(changes.appearance);
      if (!userId) return null;
      const result = await savePreferences(userId, preferences, changes);
      setLoaded({ userId, preferences: result.preferences });
      return result.commit;
    },
    [preferences, setAppearance, userId],
  );

  const value = useMemo(() => ({ preferences, updatePreferences }), [preferences, updatePreferences]);
  return <PreferencesContext value={value}>{children}</PreferencesContext>;
}

export function usePreferences(): PreferencesContextValue {
  const context = use(PreferencesContext);
  if (!context) throw new Error('usePreferences must be used inside <PreferencesProvider>.');
  return context;
}
