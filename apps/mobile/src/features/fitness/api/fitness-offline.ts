import AsyncStorage from '@react-native-async-storage/async-storage';

import { hasPending, type MergeRule } from '@/lib/offline/outbox';
import { commitChange, registerOutboxHandler, type CommitResult } from '@/lib/offline/sync-engine';
import { supabase } from '@/lib/supabase/client';
import { toRemoteError } from '@/lib/supabase/remote-error';

const CACHE_KEY_PREFIX = 'calnet:fitness:v1:';
export const WORKOUT_SAVE_KIND = 'workout.save';
export const WORKOUT_DELETE_KIND = 'workout.delete';
const WORKOUT_KINDS = [WORKOUT_SAVE_KIND, WORKOUT_DELETE_KIND] as const;

export type FitnessCacheSnapshot = {
  plans: unknown[];
  sessions: unknown[];
  schedule: unknown[];
  activities: unknown[];
  goals: unknown[];
  updatedAt: string;
};

type WorkoutSavePayload = {
  userId: string;
  sessionId: string;
  sessionRow: Record<string, unknown>;
  setRows: Record<string, unknown>[];
};

type WorkoutDeletePayload = {
  userId: string;
  sessionId: string;
};

export async function readCachedFitness(userId: string): Promise<FitnessCacheSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY_PREFIX + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FitnessCacheSnapshot>;
    if (!Array.isArray(parsed.plans) || !Array.isArray(parsed.sessions)) return null;
    return parsed as FitnessCacheSnapshot;
  } catch {
    return null;
  }
}

export async function writeCachedFitness(userId: string, snapshot: Omit<FitnessCacheSnapshot, 'updatedAt'>): Promise<void> {
  try {
    const payload: FitnessCacheSnapshot = { ...snapshot, updatedAt: new Date().toISOString() };
    await AsyncStorage.setItem(CACHE_KEY_PREFIX + userId, JSON.stringify(payload));
  } catch {
    // Non-critical cache write.
  }
}

export function hasPendingWorkouts(userId: string): Promise<boolean> {
  return hasPending(userId, WORKOUT_KINDS);
}

const mergeWorkoutSave: MergeRule = (waiting, incoming) => {
  const before = waiting.payload as WorkoutSavePayload;
  const after = incoming.payload as WorkoutSavePayload;
  if (before.userId !== after.userId || before.sessionId !== after.sessionId) return null;
  return incoming;
};

export function commitWorkoutSave(
  userId: string,
  sessionId: string,
  sessionRow: Record<string, unknown>,
  setRows: Record<string, unknown>[],
): Promise<CommitResult> {
  const payload: WorkoutSavePayload = { userId, sessionId, sessionRow, setRows };
  return commitChange(userId, WORKOUT_SAVE_KIND, payload, { merge: mergeWorkoutSave });
}

export function commitWorkoutDelete(userId: string, sessionId: string): Promise<CommitResult> {
  const payload: WorkoutDeletePayload = { userId, sessionId };
  return commitChange(userId, WORKOUT_DELETE_KIND, payload);
}

registerOutboxHandler(WORKOUT_SAVE_KIND, async (raw) => {
  const payload = raw as WorkoutSavePayload;
  const { error: sessionError, status: sessionStatus } = await supabase
    .from('fit_sessions')
    .upsert(payload.sessionRow as never);
  if (sessionError) throw toRemoteError(sessionError, sessionStatus);

  if (payload.setRows.length > 0) {
    const { error: setsError, status: setsStatus } = await supabase
      .from('fit_session_sets')
      .upsert(payload.setRows as never);
    if (setsError) throw toRemoteError(setsError, setsStatus);
  }
});

registerOutboxHandler(WORKOUT_DELETE_KIND, async (raw) => {
  const payload = raw as WorkoutDeletePayload;
  const { error, status } = await supabase.from('fit_sessions').delete().eq('id', payload.sessionId);
  if (error) throw toRemoteError(error, status);
});
