import * as Notifications from 'expo-notifications';
import { useRouter, type Href } from 'expo-router';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { useToast, type IconName } from '@/components/ui';
import { supabase } from '@/lib/supabase/client';

import {
  enablePushNotifications,
  hasSavedPushToken,
  isPushPermissionGranted,
  syncPushTokenIfGranted,
} from '../lib/push-notifications';


export type NotificationKind = 'reminder' | 'achievement' | 'expert' | 'announcement' | 'security';

export const NOTIFICATION_KINDS: Record<NotificationKind, { label: string; icon: IconName }> = {
  reminder: { label: 'Reminder', icon: 'timer' },
  achievement: { label: 'Achievement', icon: 'trophy' },
  expert: { label: 'Expert', icon: 'verified' },
  announcement: { label: 'CalNet', icon: 'sparkles' },
  security: { label: 'Account', icon: 'lock' },
};

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  receivedAt: string;
  isRead: boolean;
  href?: Href;
};

type NotificationRow = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

type NotificationsStore = {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  isPushOn: boolean;
  isPushChecked: boolean;
  isEnablingPush: boolean;
  enablePush: () => Promise<void>;
  refresh: () => Promise<void>;
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
};

const NotificationsContext = createContext<NotificationsStore | null>(null);

function toNotification(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body ?? '',
    receivedAt: row.created_at,
    isRead: row.is_read,
    href: row.link ? (row.link as Href) : undefined,
  };
}

function defaultTabForKind(kind: unknown): 'all' | 'experts' | 'updates' {
  if (kind === 'expert') return 'experts';
  if (kind === 'announcement' || kind === 'security') return 'updates';
  return 'all';
}

function resolveNotificationHref(response: Notifications.NotificationResponse): Href {
  const data = response.notification.request.content.data;
  const link = data?.link;
  const tab = defaultTabForKind(data?.kind);

  if (typeof link === 'string' && link.startsWith('/')) {
    if (link === '/notifications') {
      return `/notifications?tab=${tab}` as Href;
    }
    return link as Href;
  }
  return `/notifications?tab=${tab}` as Href;
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const router = useRouter();
  const lastHandledResponseId = useRef<string | null>(null);
  const lastErrorToastAt = useRef(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setLoading] = useState(false);
  const [isPushOn, setPushOn] = useState(false);
  const [isPushChecked, setPushChecked] = useState(false);
  const [isEnablingPush, setEnablingPush] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const syncPushStatus = useCallback(async () => {
    const granted = await isPushPermissionGranted();
    if (!granted) {
      setPushOn(false);
      setPushChecked(true);
      return;
    }
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session?.user ?? null;
    const saved = user ? await hasSavedPushToken(user.id) : false;
    setPushOn(saved);
    setPushChecked(true);
  }, []);

  const refresh = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session?.user ?? null;
    if (!user) {
      setUserId(null);
      setNotifications([]);
      return;
    }

    setUserId(user.id);
    setLoading(true);
    const { data, error } = await supabase
      .from('notifications')
      .select('id, kind, title, body, link, is_read, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    setLoading(false);

    if (error) {
      const now = Date.now();
      if (now - lastErrorToastAt.current > 15_000) {
        lastErrorToastAt.current = now;
        toast.error('Could not refresh notifications.');
      }
      return;
    }

    if (Array.isArray(data)) {
      setNotifications((data as NotificationRow[]).map(toNotification));
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      await syncPushStatus();
      await refresh();
    });

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') void syncPushStatus();
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUserId(session.user.id);
        void refresh();
      } else {
        setUserId(null);
        setNotifications([]);
      }
    });

    return () => {
      active = false;
      appStateSub.remove();
      subscription.unsubscribe();
    };
  }, [refresh, syncPushStatus]);

  // Silently re-register this device's push token after sign-in when OS permission is already granted.
  useEffect(() => {
    if (!userId) return;
    void syncPushTokenIfGranted();
  }, [userId]);

  // Navigate to the target screen or matching inbox tab when a push notification is tapped.
  useEffect(() => {
    if (Platform.OS === 'web' || !userId) return;

    const handleResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const responseId = response.notification.request.identifier;
      if (lastHandledResponseId.current === responseId) return;
      lastHandledResponseId.current = responseId;

      const notificationId = response.notification.request.content.data?.notificationId;
      if (typeof notificationId === 'string' && notificationId.length > 0) {
        setNotifications((current) =>
          current.map((item) => (item.id === notificationId ? { ...item, isRead: true } : item)),
        );
        void supabase.rpc('mark_notifications_read', { p_ids: [notificationId] });
      }

      void refresh();
      router.push(resolveNotificationHref(response));
    };

    void Notifications.getLastNotificationResponseAsync().then(handleResponse);
    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);

    return () => {
      sub.remove();
    };
  }, [userId, refresh, router]);

  // Real-time in-app notifications whenever a new row is inserted for this user.
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          const row = payload.new as NotificationRow;
          const incoming = toNotification(row);
          setNotifications((current) => (current.some((n) => n.id === incoming.id) ? current : [incoming, ...current]));
          toast.info(incoming.title);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, toast]);

  const enablePush = useCallback(async () => {
    if (isEnablingPush) return;
    setEnablingPush(true);
    try {
      const result = await enablePushNotifications();
      if (result.ok) {
        setPushOn(true);
        setPushChecked(true);
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } finally {
      setEnablingPush(false);
    }
  }, [isEnablingPush, toast]);

  const markRead = useCallback(
    (id: string) => {
      setNotifications((current) => current.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
      void (async () => {
        const { error } = await supabase.rpc('mark_notifications_read', { p_ids: [id] });
        if (error) {
          toast.error('Could not mark notification as read.');
          void refresh();
        }
      })();
    },
    [refresh, toast],
  );

  const markAllRead = useCallback(() => {
    setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    void (async () => {
      const { error } = await supabase.rpc('mark_notifications_read', { p_ids: undefined });
      if (error) {
        toast.error('Could not mark notifications as read.');
        void refresh();
      } else {
        toast.success('All notifications marked read');
      }
    })();
  }, [refresh, toast]);

  const remove = useCallback(
    (id: string) => {
      setNotifications((current) => current.filter((item) => item.id !== id));
      void (async () => {
        const { error } = await supabase.from('notifications').delete().eq('id', id);
        if (error) {
          toast.error('Could not delete notification.');
          void refresh();
        } else {
          toast.success('Notification removed');
        }
      })();
    },
    [refresh, toast],
  );

  const value = useMemo<NotificationsStore>(
    () => ({
      notifications,
      unreadCount: notifications.filter((item) => !item.isRead).length,
      isLoading,
      isPushOn,
      isPushChecked,
      isEnablingPush,
      enablePush,
      refresh,
      markRead,
      markAllRead,
      remove,
    }),
    [notifications, isLoading, isPushOn, isPushChecked, isEnablingPush, enablePush, refresh, markRead, markAllRead, remove],
  );

  return <NotificationsContext value={value}>{children}</NotificationsContext>;
}

export function useNotifications(): NotificationsStore {
  const value = use(NotificationsContext);
  if (!value) throw new Error('useNotifications must be used inside <NotificationsProvider>.');
  return value;
}