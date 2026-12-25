import AsyncStorage from '@react-native-async-storage/async-storage';

import { hasPending, type MergeRule } from '@/lib/offline/outbox';
import { commitChange, registerOutboxHandler, type CommitResult } from '@/lib/offline/sync-engine';
import { supabase } from '@/lib/supabase/client';
import type { Json, UserPreferencesRow } from '@/lib/supabase/database.types';
import { toRemoteError } from '@/lib/supabase/remote-error';
import type { MeasurementUnits } from '@/lib/units';
import type { AppearancePreference } from '@/theme';

import { DEFAULT_PREFERENCES, NOTIFICATION_COLUMNS, type NotificationKey, type Preferences } from '../preferences-types';

const CACHE_KEY_PREFIX = 'calnet:preferences:v1:';
const KIND = 'preferences.update';

const PREFERENCES_COLUMNS =
  'measurement_units, appearance, notify_nutrition, notify_workouts, notify_consultations, notify_expert_messages, notify_announcements' as const;

type SelectedPreferencesRow = Pick<
  UserPreferencesRow,
  | 'measurement_units'
  | 'appearance'
  | 'notify_nutrition'
  | 'notify_workouts'
  | 'notify_consultations'
  | 'notify_expert_messages'
  | 'notify_announcements'
>;

function parseUnits(value: string): MeasurementUnits {
  return value === 'imperial' || value === 'metric' ? value : DEFAULT_PREFERENCES.units;
}

function parseAppearance(value: string): AppearancePreference {
  return value === 'light' || value === 'dark' || value === 'system' ? value : DEFAULT_PREFERENCES.appearance;
}

export function toPreferences(row: SelectedPreferencesRow): Preferences {
  return {
    units: parseUnits(row.measurement_units),
    appearance: parseAppearance(row.appearance),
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
  const { data, error } = await supabase
    .from('user_preferences')
    .select(PREFERENCES_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();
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
  const { error, status } = await supabase.rpc('update_my_preferences', { p_changes: raw as Json });
  if (error) throw toRemoteError(error, status);
});