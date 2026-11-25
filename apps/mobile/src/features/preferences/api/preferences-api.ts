import AsyncStorage from '@react-native-async-storage/async-storage';

import { hasPending, type MergeRule } from '@/lib/offline/outbox';
import { commitChange, registerOutboxHandler, type CommitResult } from '@/lib/offline/sync-engine';
import { supabase } from '@/lib/supabase/client';
import type { UserPreferencesRow } from '@/lib/supabase/database.types';
import { toRemoteError } from '@/lib/supabase/remote-error';

import { DEFAULT_PREFERENCES, NOTIFICATION_COLUMNS, type NotificationKey, type Preferences } from '../preferences-types';

const CACHE_KEY_PREFIX = 'calnet:preferences:v1:';
const KIND = 'preferences.update';

export function toPreferences(row: UserPreferencesRow): Preferences {
  return {
    units: row.measurement_units,
    appearance: row.appearance,
    notifications: {
      nutrition: row.notify_nutrition,
      workouts: row.notify_workouts,
      consultations: row.notify_consultations,
      expertMessages: row.notify_expert_messages,
      announcements: row.notify_announcements,
    },
  };
}

/** Database columns for a partial change. */
export function toPreferenceColumns(changes: Partial<Preferences>): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  if (changes.units) columns.measurement_units = changes.units;
  if (changes.appearance) columns.appearance = changes.appearance;
  for (const [key, value] of Object.entries(changes.notifications ?? {})) {
    columns[NOTIFICATION_COLUMNS[key as NotificationKey]] = value;
  }
  return columns;
}

export async function readCachedPreferences(userId: string): Promise<Preferences | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY_PREFIX + userId);
    return raw ? { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Preferences) } : null;
  } catch {
    return null;
  }
}

async function writeCachedPreferences(userId: string, preferences: Preferences): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_KEY_PREFIX + userId, JSON.stringify(preferences));
  } catch {
    // Non-critical.
  }
}

/** Server copy, unless this phone has unsynced changes (they are newer). */
export async function loadPreferences(userId: string): Promise<Preferences | null> {
  if (await hasPending(userId, [KIND])) return readCachedPreferences(userId);
  const { data, error } = await supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle();
  if (error || !data) return null;
  const preferences = toPreferences(data);
  await writeCachedPreferences(userId, preferences);
  return preferences;
}

const mergePreferenceUpdates: MergeRule = (waiting, incoming) => ({
  ...waiting,
  payload: { ...(waiting.payload as object), ...(incoming.payload as object) },
});

/** Applies on the phone at once and syncs in the background (FR-UA-02.6). */
export async function savePreferences(
  userId: string,
  current: Preferences,
  changes: Partial<Preferences>,
): Promise<{ preferences: Preferences; commit: CommitResult }> {
  const preferences: Preferences = {
    ...current,
    ...changes,
    notifications: { ...current.notifications, ...changes.notifications },
  };
  await writeCachedPreferences(userId, preferences);
  const commit = await commitChange(userId, KIND, toPreferenceColumns(changes), { merge: mergePreferenceUpdates });
  return { preferences, commit };
}

registerOutboxHandler(KIND, async (raw) => {
  const { error, status } = await supabase.rpc('update_my_preferences', { p_changes: raw as Record<string, unknown> });
  if (error) throw toRemoteError(error, status);
});
