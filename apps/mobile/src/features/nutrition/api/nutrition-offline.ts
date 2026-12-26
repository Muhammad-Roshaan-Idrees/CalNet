import AsyncStorage from '@react-native-async-storage/async-storage';

import { hasPending, type MergeRule } from '@/lib/offline/outbox';
import { commitChange, registerOutboxHandler, type CommitResult } from '@/lib/offline/sync-engine';
import { supabase } from '@/lib/supabase/client';
import { toRemoteError } from '@/lib/supabase/remote-error';

import type { DiaryEntry, Food } from '../nutrition-types';

const CACHE_KEY_PREFIX = 'calnet:nutrition:v1:';
export const DIARY_UPSERT_KIND = 'diary.upsert';
export const DIARY_DELETE_KIND = 'diary.delete';
const DIARY_KINDS = [DIARY_UPSERT_KIND, DIARY_DELETE_KIND] as const;

export type NutritionCacheSnapshot = {
  entries: DiaryEntry[];
  personalFoods: Food[];
  catalogFoods: Food[];
  updatedAt: string;
};

type DiaryUpsertPayload = {
  userId: string;
  entryId: string;
  rows: Record<string, unknown>[];
};

type DiaryDeletePayload = {
  userId: string;
  entryId: string;
};

export async function readCachedNutrition(userId: string): Promise<NutritionCacheSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY_PREFIX + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NutritionCacheSnapshot>;
    if (!Array.isArray(parsed.entries) || !Array.isArray(parsed.personalFoods) || !Array.isArray(parsed.catalogFoods)) {
      return null;
    }
    return parsed as NutritionCacheSnapshot;
  } catch {
    return null;
  }
}

export async function writeCachedNutrition(userId: string, snapshot: Omit<NutritionCacheSnapshot, 'updatedAt'>): Promise<void> {
  try {
    const payload: NutritionCacheSnapshot = { ...snapshot, updatedAt: new Date().toISOString() };
    await AsyncStorage.setItem(CACHE_KEY_PREFIX + userId, JSON.stringify(payload));
  } catch {
    // Non-critical cache write.
  }
}

export function hasPendingDiary(userId: string): Promise<boolean> {
  return hasPending(userId, DIARY_KINDS);
}

const mergeDiaryUpsert: MergeRule = (waiting, incoming) => {
  const before = waiting.payload as DiaryUpsertPayload;
  const after = incoming.payload as DiaryUpsertPayload;
  if (before.userId !== after.userId || before.entryId !== after.entryId) return null;
  if (before.rows.length !== 1 || after.rows.length !== 1) return null;
  return incoming;
};

export function commitDiaryUpsert(userId: string, entryId: string, rows: Record<string, unknown>[]): Promise<CommitResult> {
  const payload: DiaryUpsertPayload = { userId, entryId, rows };
  return commitChange(userId, DIARY_UPSERT_KIND, payload, { merge: mergeDiaryUpsert });
}

export function commitDiaryDelete(userId: string, entryId: string): Promise<CommitResult> {
  const payload: DiaryDeletePayload = { userId, entryId };
  return commitChange(userId, DIARY_DELETE_KIND, payload);
}

registerOutboxHandler(DIARY_UPSERT_KIND, async (raw) => {
  const payload = raw as DiaryUpsertPayload;
  const { error, status } = await supabase.from('diary_entries').upsert(payload.rows as never);
  if (error) throw toRemoteError(error, status);
});

registerOutboxHandler(DIARY_DELETE_KIND, async (raw) => {
  const payload = raw as DiaryDeletePayload;
  const { error, status } = await supabase.from('diary_entries').delete().eq('id', payload.entryId);
  if (error) throw toRemoteError(error, status);
});
