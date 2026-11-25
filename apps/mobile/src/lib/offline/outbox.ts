import AsyncStorage from '@react-native-async-storage/async-storage';

import { createUuid } from '@/lib/uuid';

/**
 * The offline outbox: changes made on the phone wait here, in order, until the server has
 * them, like a chat app's unsent messages. It survives app restarts (stored on the device).
 *
 * Each feature defines its own operation kinds and payloads; the outbox only stores and
 * orders them. Sending is done by the sync engine.
 */
export type OutboxEntry = {
  id: string;
  userId: string;
  kind: string;
  payload: unknown;
  createdAt: number;
  attempts: number;
  /** Not retried before this time (back-off after a failure). */
  nextAttemptAt: number;
  lastError?: string;
};

/** Changes the server refused (e.g. invalid values); kept so the app can explain them. */
export type RejectedEntry = Pick<OutboxEntry, 'id' | 'kind' | 'createdAt'> & { reason: string; rejectedAt: number };

type OutboxState = { pending: OutboxEntry[]; rejected: RejectedEntry[] };

/** How a new entry combines with one already waiting. */
export type MergeRule = (waiting: OutboxEntry, incoming: OutboxEntry) => OutboxEntry | null;

const KEY_PREFIX = 'calnet:outbox:v1:';
const MAX_REJECTED = 20;

type Listener = () => void;
const listeners = new Set<Listener>();
/** Entry being sent right now; never merged into, so a change made mid-send is not lost. */
let inFlightId: string | null = null;

export function subscribeToOutbox(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

export async function readOutbox(userId: string): Promise<OutboxState> {
  try {
    const raw = await AsyncStorage.getItem(KEY_PREFIX + userId);
    if (!raw) return { pending: [], rejected: [] };
    const parsed = JSON.parse(raw) as Partial<OutboxState>;
    return { pending: parsed.pending ?? [], rejected: parsed.rejected ?? [] };
  } catch {
    return { pending: [], rejected: [] };
  }
}

async function writeOutbox(userId: string, state: OutboxState): Promise<void> {
  await AsyncStorage.setItem(KEY_PREFIX + userId, JSON.stringify(state));
  notify();
}

/** Adds a change to the end of the queue, merging it into a waiting change of the same kind when allowed. */
export async function enqueue(
  userId: string,
  kind: string,
  payload: unknown,
  merge?: MergeRule,
): Promise<OutboxEntry> {
  const state = await readOutbox(userId);
  const entry: OutboxEntry = {
    id: createUuid(),
    userId,
    kind,
    payload,
    createdAt: Date.now(),
    attempts: 0,
    nextAttemptAt: 0,
  };

  if (merge) {
    for (let index = state.pending.length - 1; index >= 0; index -= 1) {
      const waiting = state.pending[index];
      if (waiting.kind !== kind || waiting.id === inFlightId) continue;
      const merged = merge(waiting, entry);
      if (merged) {
        state.pending[index] = merged;
        await writeOutbox(userId, state);
        return merged;
      }
      break;
    }
  }

  state.pending.push(entry);
  await writeOutbox(userId, state);
  return entry;
}

export async function hasPending(userId: string, kinds?: readonly string[]): Promise<boolean> {
  const { pending } = await readOutbox(userId);
  return kinds ? pending.some((entry) => kinds.includes(entry.kind)) : pending.length > 0;
}

export function markInFlight(entryId: string | null): void {
  inFlightId = entryId;
}

export async function removeEntry(userId: string, entryId: string): Promise<void> {
  const state = await readOutbox(userId);
  state.pending = state.pending.filter((entry) => entry.id !== entryId);
  await writeOutbox(userId, state);
}

export async function scheduleRetry(userId: string, entryId: string, error: string, now = Date.now()): Promise<void> {
  const state = await readOutbox(userId);
  state.pending = state.pending.map((entry) =>
    entry.id === entryId
      ? { ...entry, attempts: entry.attempts + 1, lastError: error, nextAttemptAt: now + retryDelay(entry.attempts + 1) }
      : entry,
  );
  await writeOutbox(userId, state);
}

export async function rejectEntry(userId: string, entryId: string, reason: string, now = Date.now()): Promise<void> {
  const state = await readOutbox(userId);
  const entry = state.pending.find((candidate) => candidate.id === entryId);
  state.pending = state.pending.filter((candidate) => candidate.id !== entryId);
  if (entry) {
    state.rejected = [
      { id: entry.id, kind: entry.kind, createdAt: entry.createdAt, reason, rejectedAt: now },
      ...state.rejected,
    ].slice(0, MAX_REJECTED);
  }
  await writeOutbox(userId, state);
}

export async function clearRejected(userId: string): Promise<void> {
  const state = await readOutbox(userId);
  await writeOutbox(userId, { ...state, rejected: [] });
}

/** Lets every waiting change be tried again now (e.g. the network just came back). */
export async function resetBackoff(userId: string): Promise<void> {
  const state = await readOutbox(userId);
  if (!state.pending.some((entry) => entry.nextAttemptAt > 0)) return;
  state.pending = state.pending.map((entry) => ({ ...entry, nextAttemptAt: 0 }));
  await writeOutbox(userId, state);
}

export async function clearOutbox(userId: string): Promise<void> {
  await AsyncStorage.removeItem(KEY_PREFIX + userId);
  notify();
}

/** 5 s, 10 s, 20 s … capped at 5 minutes. */
export function retryDelay(attempt: number): number {
  return Math.min(5_000 * 2 ** Math.max(0, attempt - 1), 300_000);
}
