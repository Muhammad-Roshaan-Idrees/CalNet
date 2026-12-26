import type { IconName } from '@/components/ui';
import { addDaysToKey, getTodayKey } from '@/lib/dates';

import type { Equipment, WorkoutPlan } from '../fitness-types';
import { findExercise } from './exercise-library';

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

export type ActivityKind = 'walk' | 'run' | 'cycling' | 'swim' | 'other';

export const ACTIVITY_KINDS: readonly { value: ActivityKind; label: string; icon: IconName; metValue: number; hasDistance: boolean }[] = [
  { value: 'walk', label: 'Walk', icon: 'walk', metValue: 4.3, hasDistance: true },
  { value: 'run', label: 'Run', icon: 'run', metValue: 8.3, hasDistance: true },
  { value: 'cycling', label: 'Cycle', icon: 'cycling', metValue: 6.8, hasDistance: true },
  { value: 'swim', label: 'Swim', icon: 'swim', metValue: 6, hasDistance: true },
  { value: 'other', label: 'Other', icon: 'bolt', metValue: 5, hasDistance: false },
];

export type ActivityRecord = {
  id: string;
  kind: ActivityKind;
  /** For "other": what it was, e.g. "Cricket". */
  name?: string;
  minutes: number;
  distanceKm: number | null;
  calories: number;
  date: string;
};

const today = getTodayKey();
const daysAgo = (days: number) => addDaysToKey(today, -days);

export const PROTOTYPE_ACTIVITIES: readonly ActivityRecord[] = [
  { id: 'activity-1', kind: 'walk', minutes: 35, distanceKm: 3.2, calories: 161, date: daysAgo(1) },
  { id: 'activity-2', kind: 'cycling', minutes: 40, distanceKm: 14, calories: 290, date: daysAgo(3) },
];

export type SessionRecord = {
  id: string;
  planName: string;
  date: string;
  durationSeconds: number;
  setsDone: number;
  setsTotal: number;
  calories: number;
  /** Personal records set in this session. */
  records: string[];
};

export const PROTOTYPE_SESSIONS: readonly SessionRecord[] = [
  { id: 's1', planName: 'Leg day', date: daysAgo(2), durationSeconds: 1460, setsDone: 10, setsTotal: 10, calories: 210, records: ['Goblet squat 28 kg × 10'] },
  { id: 's2', planName: 'Push day', date: daysAgo(4), durationSeconds: 1630, setsDone: 13, setsTotal: 14, calories: 236, records: [] },
  { id: 's3', planName: 'Core at home', date: daysAgo(7), durationSeconds: 1210, setsDone: 12, setsTotal: 12, calories: 168, records: ['Plank 1 min 40 s'] },
  { id: 's4', planName: 'Leg day', date: daysAgo(9), durationSeconds: 1380, setsDone: 9, setsTotal: 10, calories: 198, records: [] },
];

export type ScheduledWorkout = { id: string; planId: string; date: string; startMinutes: number };

/** Start times offered when scheduling, in minutes after midnight. */
export const START_TIMES = [360, 420, 1020, 1080, 1140, 1200] as const;

export const PROTOTYPE_SCHEDULE: readonly ScheduledWorkout[] = [
  { id: 'w1', planId: 'push-day', date: today, startMinutes: 1080 },
  { id: 'w2', planId: 'leg-day', date: addDaysToKey(today, 2), startMinutes: 420 },
  { id: 'w3', planId: 'home-core', date: addDaysToKey(today, 4), startMinutes: 1140 },
];

export type GoalKind = 'weight' | 'workouts' | 'distance' | 'lift';

export const GOAL_KINDS: readonly { value: GoalKind; label: string; unit: string; icon: IconName }[] = [
  { value: 'weight', label: 'Reach a weight', unit: 'kg', icon: 'scale' },
  { value: 'workouts', label: 'Workouts a week', unit: 'workouts', icon: 'exercise' },
  { value: 'distance', label: 'Distance a month', unit: 'km', icon: 'run' },
  { value: 'lift', label: 'Lift a weight', unit: 'kg', icon: 'trophy' },
];

export type FitnessGoal = {
  id: string;
  kind: GoalKind;
  title: string;
  start: number;
  current: number;
  target: number;
  /** Optional deadline, YYYY-MM-DD. */
  targetDate: string | null;
  status: 'active' | 'paused';
};

export const PROTOTYPE_GOALS: readonly FitnessGoal[] = [
  { id: 'g1', kind: 'workouts', title: 'Train 4 times a week', start: 0, current: 2, target: 4, targetDate: null, status: 'active' },
  { id: 'g2', kind: 'lift', title: 'Bench press 30 kg', start: 14, current: 22.5, target: 30, targetDate: addDaysToKey(today, 60), status: 'active' },
  { id: 'g3', kind: 'distance', title: 'Walk 40 km this month', start: 0, current: 17.2, target: 40, targetDate: null, status: 'paused' },
];

export type ProgressPeriod = 'week' | 'month' | 'custom';

/** Best dumbbell bench press set in kilograms, oldest first, with the period's totals. */
export const PROTOTYPE_PROGRESS: Record<'week' | 'month', { values: readonly number[]; workouts: number; minutes: number; calories: number }> = {
  week: { values: [20, 20, 22.5], workouts: 2, minutes: 84, calories: 512 },
  month: { values: [14, 16, 16, 17.5, 17.5, 20, 20, 22.5], workouts: 11, minutes: 446, calories: 2730 },
};

export const PROTOTYPE_RECORDS = [
  { exerciseId: 'dumbbell-bench-press', value: '22.5 kg × 8', change: '+2.5 kg' },
  { exerciseId: 'goblet-squat', value: '28 kg × 10', change: '+4 kg' },
  { exerciseId: 'plank', value: '1 min 40 s', change: '+15 s' },
] as const;

export function formatClock(minutes: number): string {
  return new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/* ---------------------------------------------------------------------------------------
 * Training profile from the questionnaire, the week plan and progress (client flow).
 * ------------------------------------------------------------------------------------- */

export type TrainingGoal = 'lose-fat' | 'build-muscle' | 'get-fitter' | 'stay-healthy';
export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced';
export type Limitation = 'knees' | 'lower-back' | 'shoulders' | 'wrists';

export const TRAINING_GOALS: readonly { value: TrainingGoal; label: string; description: string; icon: IconName }[] = [
  { value: 'lose-fat', label: 'Lose fat', description: 'More movement, steady strength work', icon: 'fire' },
  { value: 'build-muscle', label: 'Build muscle', description: 'Heavier sets, more rest', icon: 'exercise' },
  { value: 'get-fitter', label: 'Get fitter', description: 'Stamina and everyday strength', icon: 'run' },
  { value: 'stay-healthy', label: 'Stay healthy', description: 'Light, regular and easy to keep', icon: 'sparkles' },
];

export const TRAINING_LEVELS: readonly { value: TrainingLevel; label: string; description: string }[] = [
  { value: 'beginner', label: 'Beginner', description: 'New, or back after a long break' },
  { value: 'intermediate', label: 'Intermediate', description: 'Training on and off for months' },
  { value: 'advanced', label: 'Advanced', description: 'Training regularly for a year or more' },
];

export const LIMITATIONS: readonly { value: Limitation; label: string }[] = [
  { value: 'knees', label: 'Knees' },
  { value: 'lower-back', label: 'Lower back' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'wrists', label: 'Wrists' },
];

export const SESSION_LENGTHS = [20, 30, 45, 60] as const;

export type FitnessProfile = {
  goal: TrainingGoal;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: Equipment[];
  level: TrainingLevel;
  limitations: Limitation[];
  notes: string;
};

export const PROTOTYPE_FITNESS_PROFILE: FitnessProfile = {
  goal: 'lose-fat',
  daysPerWeek: 4,
  sessionMinutes: 45,
  equipment: ['dumbbells'],
  level: 'beginner',
  limitations: ['knees'],
  notes: '',
};

export type Intensity = 'Light' | 'Moderate' | 'Hard';

/** How each sample plan reads in the week list. */
export const PLAN_DETAILS: Record<string, { type: string; intensity: Intensity }> = {
  'push-day': { type: 'Upper body', intensity: 'Moderate' },
  'leg-day': { type: 'Lower body', intensity: 'Hard' },
  'home-core': { type: 'Core', intensity: 'Light' },
};

export function getPlanDetails(plan: string | WorkoutPlan): { type: string; intensity: Intensity } {
  if (typeof plan === 'string') {
    return PLAN_DETAILS[plan] ?? { type: 'Full body', intensity: 'Moderate' };
  }
  const known = PLAN_DETAILS[plan.id];
  if (known) return known;

  const resolved = plan.exercises.map((ex) => findExercise(ex.exerciseId)).filter((ex): ex is NonNullable<typeof ex> => Boolean(ex));
  if (resolved.length === 0) return { type: 'Full body', intensity: 'Moderate' };

  const groups = new Set(resolved.map((ex) => ex.muscleGroup));
  const hasUpper = groups.has('chest') || groups.has('back') || groups.has('shoulders') || groups.has('arms');
  const hasLower = groups.has('legs');

  let type = 'Full body';
  if (groups.size === 1 && groups.has('core')) type = 'Core';
  else if (groups.size === 1 && groups.has('cardio')) type = 'Cardio';
  else if (groups.size === 1 && groups.has('flexibility')) type = 'Mobility';
  else if (hasLower && !hasUpper) type = 'Lower body';
  else if (hasUpper && !hasLower) type = 'Upper body';

  const totalSets = plan.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const avgMet = resolved.reduce((sum, ex) => sum + ex.metValue, 0) / resolved.length;
  const intensity: Intensity = totalSets >= 14 || avgMet >= 6.5 ? 'Hard' : totalSets <= 6 && avgMet < 4.5 ? 'Light' : 'Moderate';

  return { type, intensity };
}

/** Sample weigh-ins as kilograms above the current weight, days ago → offset. */
export const PROTOTYPE_WEIGH_IN_OFFSETS: readonly [number, number][] = [
  [56, 3.1], [49, 2.8], [42, 2.6], [35, 2.0], [28, 1.7], [21, 1.4], [14, 0.9], [7, 0.6], [0, 0],
];

export type BodyMeasurement = { id: string; date: string; waistCm: number | null; hipsCm: number | null; armCm: number | null };

export const PROTOTYPE_MEASUREMENTS: readonly BodyMeasurement[] = [
  { id: 'm1', date: daysAgo(28), waistCm: 92, hipsCm: 101, armCm: 31 },
  { id: 'm2', date: daysAgo(14), waistCm: 90.5, hipsCm: 100, armCm: 31.5 },
  { id: 'm3', date: daysAgo(1), waistCm: 89, hipsCm: 99, armCm: 32 },
];

/** Weekly goal pace for the weight chart, kilograms a week (negative = losing). */
export const WEIGHT_PACE_KG_PER_WEEK = -0.5;
