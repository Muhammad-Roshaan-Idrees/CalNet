import AsyncStorage from '@react-native-async-storage/async-storage';

import { readOutbox, type MergeRule } from '@/lib/offline/outbox';
import { commitChange, registerOutboxHandler, type CommitResult } from '@/lib/offline/sync-engine';
import { supabase } from '@/lib/supabase/client';
import { toRemoteError } from '@/lib/supabase/remote-error';

const CACHE_KEY_PREFIX = 'calnet:water:v1:';
const KIND = 'water.set';

export const WATER_GOAL = 8;
export const MAX_WATER_GLASSES = 20;

type WaterPayload = {
  userId: string;
  date: string;
  glasses: number;
  updatedAt: string;
};

function cacheKey(userId: string, date: string): string {
  return `${CACHE_KEY_PREFIX}${userId}:${date}`;
}

export function clampWaterGlasses(value: number): number {
  return Math.max(0, Math.min(MAX_WATER_GLASSES, Math.round(value)));
}

export async function readCachedWater(userId: string, date: string): Promise<number | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(userId, date));
    if (raw === null) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampWaterGlasses(parsed) : null;
  } catch {
    return null;
  }
}

async function writeCachedWater(userId: string, date: string, glasses: number): Promise<void> {
  try {
    await AsyncStorage.setItem(cacheKey(userId, date), String(clampWaterGlasses(glasses)));
  } catch {
    // Non-critical cache write.
  }
}

/** Loads glasses for a day; keeps the local copy only when an unsynced tap exists for this exact date. */
export async function loadWaterGlasses(userId: string, date: string): Promise<number | null> {
  const cached = await readCachedWater(userId, date);
  const outbox = await readOutbox(userId);
  const hasPendingForDate = outbox.pending.some((entry) => {
    if (entry.kind !== KIND) return false;
    const payload = entry.payload as Partial<WaterPayload> | null;
    return payload?.date === date;
  });
  if (hasPendingForDate) return cached;

  const { data, error } = await supabase
    .from('water_logs')
    .select('glasses')
    .eq('user_id', userId)
    .eq('log_date', date)
    .maybeSingle();

  if (error) return cached;

  const glasses = clampWaterGlasses(data?.glasses ?? 0);
  await writeCachedWater(userId, date, glasses);
  return glasses;
}

/** Coalesces rapid +/- taps for the same user + date into a single upsert. */
const mergeWaterUpdates: MergeRule = (waiting, incoming) => {
  const before = waiting.payload as WaterPayload;
  const after = incoming.payload as WaterPayload;
  if (before.userId !== after.userId || before.date !== after.date) return null;
  return incoming;
};

/** Applies locally immediately and syncs to `public.water_logs` through the offline outbox. */
export async function saveWaterGlasses(
  userId: string,
  date: string,
  glasses: number,
): Promise<{ glasses: number; commit: CommitResult }> {
  const clamped = clampWaterGlasses(glasses);
  await writeCachedWater(userId, date, clamped);
  const payload: WaterPayload = {
    userId,
    date,
    glasses: clamped,
    updatedAt: new Date().toISOString(),
  };
  const commit = await commitChange(userId, KIND, payload, { merge: mergeWaterUpdates });
  return { glasses: clamped, commit };
}

registerOutboxHandler(KIND, async (raw) => {
  const payload = raw as WaterPayload;
  const { error, status } = await supabase.from('water_logs').upsert(
    {
      user_id: payload.userId,
      log_date: payload.date,
      glasses: payload.glasses,
      updated_at: payload.updatedAt,
    },
    { onConflict: 'user_id,log_date' },
  );
  if (error) throw toRemoteError(error, status);
});