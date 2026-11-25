import type { AppearancePreference } from '@/theme';
import type { MeasurementUnits } from '@/lib/units';

export type NotificationKey = 'nutrition' | 'workouts' | 'consultations' | 'expertMessages' | 'announcements';

export type Preferences = {
  units: MeasurementUnits;
  appearance: AppearancePreference;
  notifications: Record<NotificationKey, boolean>;
};

/** FR-UA-02 defaults; appearance starts on light. */
export const DEFAULT_PREFERENCES: Preferences = {
  units: 'metric',
  appearance: 'light',
  notifications: {
    nutrition: true,
    workouts: true,
    consultations: true,
    expertMessages: true,
    announcements: false,
  },
};

export const NOTIFICATION_OPTIONS: readonly { key: NotificationKey; title: string; description: string }[] = [
  { key: 'nutrition', title: 'Nutrition reminders', description: 'Meals and daily targets' },
  { key: 'workouts', title: 'Workout reminders', description: 'Scheduled sessions' },
  { key: 'consultations', title: 'Consultation updates', description: 'Bookings and appointments' },
  { key: 'expertMessages', title: 'Expert messages', description: 'Replies from your experts' },
  { key: 'announcements', title: 'Announcements', description: 'News and helpful tips' },
];

export const NOTIFICATION_COLUMNS: Record<NotificationKey, string> = {
  nutrition: 'notify_nutrition',
  workouts: 'notify_workouts',
  consultations: 'notify_consultations',
  expertMessages: 'notify_expert_messages',
  announcements: 'notify_announcements',
};
