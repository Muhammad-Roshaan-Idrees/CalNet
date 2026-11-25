import { RemoteError, toRemoteError } from '@/lib/supabase/remote-error';

import {
  enqueue,
  hasPending,
  markInFlight,
  readOutbox,
  rejectEntry,
  removeEntry,
  scheduleRetry,
  type MergeRule,
} from './outbox';

/** Sends one queued change to the server. Throw to keep it (retryable) or reject it. */
export type OutboxHandler = (payload: unknown) => Promise<void>;

const handlers = new Map<string, OutboxHandler>();

/** Each feature registers how its changes reach the server, once, at module load. */
export function registerOutboxHandler(kind: string, handler: OutboxHandler): void {
  handlers.set(kind, handler);
}

export type FlushResult = { sent: number; remaining: number; rejected: number };

let activeFlush: Promise<FlushResult> | null = null;

/**
 * Sends waiting changes oldest-first. Stops at the first one that can't be sent yet, so
 * changes always reach the server in the order they were made.
 */
export function flushOutbox(userId: string, now: () => number = Date.now): Promise<FlushResult> {
  if (activeFlush) return activeFlush;
  activeFlush = runFlush(userId, now).finally(() => {
    activeFlush = null;
  });
  return activeFlush;
}

async function runFlush(userId: string, now: () => number): Promise<FlushResult> {
  let sent = 0;
  let rejected = 0;

  for (;;) {
    const { pending } = await readOutbox(userId);
    const head = pending[0];
    if (!head || head.nextAttemptAt > now()) return { sent, remaining: pending.length, rejected };

    const handler = handlers.get(head.kind);
    if (!handler) {
      await rejectEntry(userId, head.id, 'This change can’t be sent by this version of the app.');
      rejected += 1;
      continue;
    }

    markInFlight(head.id);
    try {
      await handler(head.payload);
      await removeEntry(userId, head.id);
      sent += 1;
    } catch (error) {
      const remoteError = toRemoteError(error);
      if (remoteError.retryable) {
        await scheduleRetry(userId, head.id, remoteError.message, now());
        const { pending: left } = await readOutbox(userId);
        return { sent, remaining: left.length, rejected };
      }
      await rejectEntry(userId, head.id, remoteError.message, now());
      rejected += 1;
    } finally {
      markInFlight(null);
    }
  }
}

export type CommitResult = { status: 'saved' } | { status: 'queued'; reason: string };

/**
 * The one way features save a change: send it now when nothing is waiting ahead of it,
 * otherwise (or when offline) queue it. A server refusal is thrown as a `RemoteError`
 * so the screen can show the reason.
 */
export async function commitChange(
  userId: string,
  kind: string,
  payload: unknown,
  options: { merge?: MergeRule } = {},
): Promise<CommitResult> {
  const handler = handlers.get(kind);
  if (!handler) throw new RemoteError('This change can’t be saved by this version of the app.', false);

  if (await hasPending(userId)) {
    await enqueue(userId, kind, payload, options.merge);
    void flushOutbox(userId);
    return { status: 'queued', reason: 'Waiting for earlier changes to sync.' };
  }

  try {
    await handler(payload);
    return { status: 'saved' };
  } catch (error) {
    const remoteError = toRemoteError(error);
    if (!remoteError.retryable) throw remoteError;
    await enqueue(userId, kind, payload, options.merge);
    return { status: 'queued', reason: remoteError.message };
  }
}
