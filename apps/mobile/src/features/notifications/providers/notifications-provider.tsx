import type { Href } from 'expo-router';
import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import type { IconName } from '@/components/ui';
import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';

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
  /** When it arrived, as an ISO time. */
  receivedAt: string;
  isRead: boolean;
  href?: Href;
};

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString();

/** Sample inbox for the UI prototype (SHOW_PROTOTYPE_DATA). */
const PROTOTYPE_NOTIFICATIONS: AppNotification[] = [
  { id: 'n1', kind: 'reminder', title: 'Dinner isn’t logged yet', body: 'You have about 400 kcal left for today.', receivedAt: hoursAgo(1), isRead: false, href: '/nutrition' },
  { id: 'n2', kind: 'achievement', title: 'New personal record', body: 'Dumbbell bench press: 22.5 kg for 8 reps.', receivedAt: hoursAgo(5), isRead: false, href: '/fitness' },
  { id: 'n3', kind: 'reminder', title: 'Push day is on today', body: '5 exercises, about 25 minutes.', receivedAt: hoursAgo(9), isRead: true, href: '/fitness' },
  { id: 'n4', kind: 'announcement', title: 'CalNet 1.1 is here', body: 'Plan your meals ahead and copy a day to the next.', receivedAt: hoursAgo(28), isRead: true, href: '/nutrition/meal-plan' },
  { id: 'n5', kind: 'security', title: 'New sign-in', body: 'Your account was opened on a Samsung phone in Islamabad.', receivedAt: hoursAgo(50), isRead: true, href: '/security' },
  { id: 'n6', kind: 'achievement', title: 'A full week', body: 'You logged food every day for 7 days.', receivedAt: hoursAgo(120), isRead: true },
];

type NotificationsStore = {
  notifications: AppNotification[];
  unreadCount: number;
  /** Whether this phone shows notifications outside the app (UI only for now). */
  isPushOn: boolean;
  setPushOn: (isOn: boolean) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
};

const NotificationsContext = createContext<NotificationsStore | null>(null);

/** In-memory inbox for the UI prototype. The server sends real notifications later. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState(SHOW_PROTOTYPE_DATA ? PROTOTYPE_NOTIFICATIONS : []);
  const [isPushOn, setPushOn] = useState(false);

  const value = useMemo<NotificationsStore>(
    () => ({
      notifications,
      unreadCount: notifications.filter((item) => !item.isRead).length,
      isPushOn,
      setPushOn,
      markRead: (id) => setNotifications((current) => current.map((item) => (item.id === id ? { ...item, isRead: true } : item))),
      markAllRead: () => setNotifications((current) => current.map((item) => ({ ...item, isRead: true }))),
      remove: (id) => setNotifications((current) => current.filter((item) => item.id !== id)),
    }),
    [notifications, isPushOn],
  );

  return <NotificationsContext value={value}>{children}</NotificationsContext>;
}

export function useNotifications(): NotificationsStore {
  const value = use(NotificationsContext);
  if (!value) throw new Error('useNotifications must be used inside <NotificationsProvider>.');
  return value;
}
