import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useSession } from '@/features/auth/providers/session-provider';
import { checkOnline, subscribeToConnectivity } from '@/lib/offline/network';
import { clearRejected, readOutbox, resetBackoff, subscribeToOutbox, type RejectedEntry } from '@/lib/offline/outbox';
import { flushOutbox } from '@/lib/offline/sync-engine';

type SyncContextValue = {
  isOnline: boolean;
  isSyncing: boolean;
  /** Changes saved on this phone that the server doesn't have yet. */
  pendingCount: number;
  /** Changes the server refused, with the reason. */
  rejected: RejectedEntry[];
  lastSyncedAt: number | null;
  syncNow: () => Promise<void>;
  dismissRejected: () => Promise<void>;
};

const SyncContext = createContext<SyncContextValue | null>(null);

/**
 * Keeps the offline outbox moving: it sends waiting changes when the app starts, when the
 * connection returns, when the app comes back to the foreground, and after every new change.
 * Everything else in the app keeps working without a connection.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { account, refreshAccount } = useSession();
  const userId = account?.id ?? null;
  const [isOnline, setOnline] = useState(true);
  const [isSyncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [rejected, setRejected] = useState<RejectedEntry[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Latest `syncNow`, for timers and listeners created earlier. */
  const syncNowRef = useRef<() => Promise<void>>(async () => undefined);

  const refreshCounts = useCallback(async () => {
    if (!userId) return;
    const state = await readOutbox(userId);
    setPendingCount(state.pending.length);
    setRejected(state.rejected);
  }, [userId]);

  const syncNow = useCallback(async () => {
    if (!userId) return;
    if (!(await checkOnline())) {
      setOnline(false);
      return;
    }
    setSyncing(true);
    try {
      const result = await flushOutbox(userId);
      if (result.sent > 0) {
        setLastSyncedAt(Date.now());
        // The server copy now includes our changes (and e.g. the uploaded photo URL).
        if (result.remaining === 0) await refreshAccount();
      }
      scheduleRetry(userId);
    } finally {
      setSyncing(false);
      await refreshCounts();
    }
  }, [userId, refreshAccount, refreshCounts]);

  /** Wakes up when the next back-off ends, so a failed change is retried on its own. */
  const scheduleRetry = (forUser: string) => {
    if (retryTimer.current) clearTimeout(retryTimer.current);
    void readOutbox(forUser).then(({ pending }) => {
      const next = pending[0]?.nextAttemptAt ?? 0;
      if (!next) return;
      retryTimer.current = setTimeout(() => void syncNowRef.current(), Math.max(1000, next - Date.now()));
    });
  };
  useEffect(() => {
    syncNowRef.current = syncNow;
  }, [syncNow]);

  // Start-up, sign-in and account switches.
  useEffect(() => {
    // Deferred to the next tick: reads storage, then updates state from the result.
    const start = setTimeout(() => {
      void refreshCounts();
      void syncNowRef.current();
    }, 0);
    return () => {
      clearTimeout(start);
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, [userId, refreshCounts]);

  // New changes and connectivity.
  useEffect(() => {
    const unsubscribeOutbox = subscribeToOutbox(() => void refreshCounts());
    const unsubscribeNetwork = subscribeToConnectivity((online) => {
      setOnline(online);
      if (online && userId) void resetBackoff(userId).then(() => syncNowRef.current());
    });
    void checkOnline().then(setOnline);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncNowRef.current();
    });
    return () => {
      unsubscribeOutbox();
      unsubscribeNetwork();
      appState.remove();
    };
  }, [refreshCounts, userId]);

  // A change queued while online (e.g. behind an earlier one) is sent right away.
  useEffect(() => {
    if (pendingCount > 0 && isOnline && !isSyncing) void syncNowRef.current();
    // Only when the count changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingCount]);

  const value = useMemo<SyncContextValue>(
    () => ({
      isOnline,
      isSyncing,
      // Nobody signed in: nothing to sync.
      pendingCount: userId ? pendingCount : 0,
      rejected: userId ? rejected : [],
      lastSyncedAt,
      syncNow,
      dismissRejected: async () => {
        if (userId) await clearRejected(userId);
      },
    }),
    [isOnline, isSyncing, pendingCount, rejected, lastSyncedAt, syncNow, userId],
  );

  return <SyncContext value={value}>{children}</SyncContext>;
}

export function useSync(): SyncContextValue {
  const sync = use(SyncContext);
  if (!sync) throw new Error('useSync must be used inside <SyncProvider>.');
  return sync;
}
