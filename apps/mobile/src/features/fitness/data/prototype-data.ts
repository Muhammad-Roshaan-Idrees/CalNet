import type { IconName } from '@/components/ui';

import type { WorkoutPlan } from '../fitness-types';

/** Sample content for the UI prototype (SHOW_PROTOTYPE_DATA). The user's own records replace it later. */

export const PROTOTYPE_PLANS: readonly WorkoutPlan[] = [
  {
    id: 'push-day',
    name: 'Push day',
    weekdays: [0, 3],
    exercises: [
      { exerciseId: 'dumbbell-bench-press', sets: 3, target: 10, restSeconds: 90 },
      { exerciseId: 'shoulder-press', sets: 3, target: 10, restSeconds: 90 },
      { exerciseId: 'lateral-raise', sets: 3, target: 12, restSeconds: 60 },
      { exerciseId: 'tricep-dip', sets: 3, target: 12, restSeconds: 60 },
      { exerciseId: 'push-up', sets: 2, target: 15, restSeconds: 60 },
    ],
  },
  {
    id: 'leg-day',
    name: 'Leg day',
    weekdays: [1],
    exercises: [
      { exerciseId: 'goblet-squat', sets: 4, target: 10, restSeconds: 90 },
      { exerciseId: 'walking-lunge', sets: 3, target: 12, restSeconds: 60 },
      { exerciseId: 'glute-bridge', sets: 3, target: 15, restSeconds: 60 },
    ],
  },
  {
    id: 'home-core',
    name: 'Core at home',
    weekdays: [5],
    exercises: [
      { exerciseId: 'plank', sets: 3, target: 45, restSeconds: 45 },
      { exerciseId: 'bicycle-crunch', sets: 3, target: 20, restSeconds: 45 },
      { exerciseId: 'superman', sets: 3, target: 30, restSeconds: 45 },
      { exerciseId: 'jumping-jacks', sets: 3, target: 60, restSeconds: 45 },
    ],
  },
];

export const WEEKLY_SESSION_GOAL = 4;
export const PROTOTYPE_SESSIONS_DONE = 2;

export type ActivityKind = 'walk' | 'run' | 'cycling' | 'swim';

export const ACTIVITY_KINDS: readonly { value: ActivityKind; label: string; icon: IconName; metValue: number }[] = [
  { value: 'walk', label: 'Walk', icon: 'walk', metValue: 4.3 },
  { value: 'run', label: 'Run', icon: 'run', metValue: 8.3 },
  { value: 'cycling', label: 'Cycle', icon: 'cycling', metValue: 6.8 },
  { value: 'swim', label: 'Swim', icon: 'swim', metValue: 6 },
];

export type ActivityRecord = { id: string; kind: ActivityKind; minutes: number; calories: number; dayLabel: string };

export const PROTOTYPE_ACTIVITIES: readonly ActivityRecord[] = [
  { id: 'activity-1', kind: 'walk', minutes: 35, calories: 161, dayLabel: 'Yesterday' },
  { id: 'activity-2', kind: 'cycling', minutes: 40, calories: 290, dayLabel: '3 days ago' },
];

export type ProgressPeriod = 'week' | 'month';

/** Best dumbbell bench press set in kilograms, oldest first, with the period's totals. */
export const PROTOTYPE_PROGRESS: Record<
  ProgressPeriod,
  { values: readonly number[]; workouts: number; minutes: number; calories: number }
> = {
  week: { values: [20, 20, 22.5], workouts: 2, minutes: 84, calories: 512 },
  month: { values: [14, 16, 16, 17.5, 17.5, 20, 20, 22.5], workouts: 11, minutes: 446, calories: 2730 },
};

export const PROTOTYPE_RECORDS = [
  { exerciseId: 'dumbbell-bench-press', value: '22.5 kg × 8', change: '+2.5 kg' },
  { exerciseId: 'goblet-squat', value: '28 kg × 10', change: '+4 kg' },
  { exerciseId: 'plank', value: '1 min 40 s', change: '+15 s' },
] as const;
