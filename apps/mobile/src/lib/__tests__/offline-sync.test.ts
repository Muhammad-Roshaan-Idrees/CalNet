import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { enqueue, readOutbox, retryDelay, type OutboxEntry } from '../offline/outbox';
import { commitChange, flushOutbox, registerOutboxHandler } from '../offline/sync-engine';
import { RemoteError } from '../supabase/remote-error';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: async (key: string) => store.get(key) ?? null,
      setItem: async (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: async (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    },
  };
});

const USER = 'user-1';
const sent: unknown[] = [];
let mode: 'ok' | 'offline' | 'reject' = 'ok';

registerOutboxHandler('test.change', async (payload) => {
  if (mode === 'offline') throw new RemoteError('offline', true);
  if (mode === 'reject') throw new RemoteError('Weight must be between 30 and 300 kg.', false, '22023');
  sent.push(payload);
});

beforeEach(() => {
  (AsyncStorage as unknown as { clear: () => void }).clear();
  sent.length = 0;
  mode = 'ok';
});

describe('commitChange', () => {
  it('sends straight away when online and nothing is waiting', async () => {
    await expect(commitChange(USER, 'test.change', { a: 1 })).resolves.toEqual({ status: 'saved' });
    expect(sent).toEqual([{ a: 1 }]);
    expect((await readOutbox(USER)).pending).toHaveLength(0);
  });

  it('queues the change when the connection fails, like an unsent message', async () => {
    mode = 'offline';
    const result = await commitChange(USER, 'test.change', { a: 1 });
    expect(result.status).toBe('queued');
    expect((await readOutbox(USER)).pending).toHaveLength(1);
  });

  it("shows the server's reason when it refuses a change, and queues nothing", async () => {
    mode = 'reject';
    await expect(commitChange(USER, 'test.change', { a: 1 })).rejects.toThrow('Weight must be between 30 and 300 kg.');
    expect((await readOutbox(USER)).pending).toHaveLength(0);
  });

  it('keeps order: a new change waits behind an earlier queued one', async () => {
    mode = 'offline';
    await commitChange(USER, 'test.change', { step: 1 });
    mode = 'ok';
    const result = await commitChange(USER, 'test.change', { step: 2 });
    expect(result.status).toBe('queued');
    await flushOutbox(USER);
    expect(sent).toEqual([{ step: 1 }, { step: 2 }]);
  });
});

describe('flushOutbox', () => {
  it('sends everything in order once back online', async () => {
    await enqueue(USER, 'test.change', { n: 1 });
    await enqueue(USER, 'test.change', { n: 2 });
    const result = await flushOutbox(USER);
    expect(result).toEqual({ sent: 2, remaining: 0, rejected: 0 });
    expect(sent).toEqual([{ n: 1 }, { n: 2 }]);
  });

  it('backs off after a failure and keeps the change', async () => {
    await enqueue(USER, 'test.change', { n: 1 });
    mode = 'offline';
    const result = await flushOutbox(USER, () => 1_000);
    expect(result.remaining).toBe(1);
    const [entry] = (await readOutbox(USER)).pending;
    expect(entry.attempts).toBe(1);
    expect(entry.nextAttemptAt).toBe(1_000 + retryDelay(1));
  });

  it('moves refused changes aside with their reason and carries on', async () => {
    await enqueue(USER, 'test.change', { n: 1 });
    mode = 'reject';
    const result = await flushOutbox(USER);
    expect(result.rejected).toBe(1);
    const state = await readOutbox(USER);
    expect(state.pending).toHaveLength(0);
    expect(state.rejected[0].reason).toBe('Weight must be between 30 and 300 kg.');
  });

  it('rejects kinds this app version cannot send', async () => {
    await enqueue(USER, 'unknown.kind', {});
    expect((await flushOutbox(USER)).rejected).toBe(1);
  });
});

describe('outbox merging', () => {
  it('merges a new change into a waiting one when the rule allows', async () => {
    const merge = (waiting: OutboxEntry, incoming: OutboxEntry): OutboxEntry => ({
      ...waiting,
      payload: { ...(waiting.payload as object), ...(incoming.payload as object) },
    });
    await enqueue(USER, 'test.change', { name: 'A' }, merge);
    await enqueue(USER, 'test.change', { city: 'Lahore' }, merge);
    const { pending } = await readOutbox(USER);
    expect(pending).toHaveLength(1);
    expect(pending[0].payload).toEqual({ name: 'A', city: 'Lahore' });
  });

  it('caps the retry delay at five minutes', () => {
    expect(retryDelay(1)).toBe(5_000);
    expect(retryDelay(2)).toBe(10_000);
    expect(retryDelay(20)).toBe(300_000);
  });
});
