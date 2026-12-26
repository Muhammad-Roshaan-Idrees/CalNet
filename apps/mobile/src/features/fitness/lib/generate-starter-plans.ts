import { EXERCISE_LIBRARY } from '../data/exercise-library';
import type { FitnessProfile, Limitation, TrainingGoal, TrainingLevel } from '../data/prototype-data';
import type { Exercise, MuscleGroup, PlanExercise, Weekday, WorkoutPlan } from '../fitness-types';

const EXCLUDED_BY_LIMITATION: Record<Limitation, readonly string[]> = {
  knees: ['bodyweight-squat', 'goblet-squat', 'walking-lunge', 'jumping-jacks', 'skipping', 'hip-flexor-stretch'],
  'lower-back': ['bent-over-row', 'superman', 'goblet-squat'],
  shoulders: ['shoulder-press', 'lateral-raise', 'push-up', 'tricep-dip', 'plank', 'jumping-jacks'],
  wrists: ['push-up', 'plank', 'tricep-dip', 'cat-cow'],
};

const WEEKDAYS_BY_COUNT: Record<number, readonly Weekday[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
};

function setsFor(level: TrainingLevel, goal: TrainingGoal): number {
  if (goal === 'stay-healthy') return 2;
  if (level === 'beginner') return 2;
  if (level === 'advanced') return 4;
  return 3;
}

function restFor(goal: TrainingGoal): number {
  if (goal === 'build-muscle') return 90;
  if (goal === 'lose-fat') return 45;
  return 60;
}

function targetFor(exercise: Exercise, goal: TrainingGoal, level: TrainingLevel): number {
  if (exercise.measure === 'time') {
    if (level === 'beginner') return 30;
    if (level === 'advanced') return 60;
    return 45;
  }
  if (goal === 'build-muscle') return 10;
  if (goal === 'lose-fat') return 15;
  return 12;
}

function maxExercisesFor(sessionMinutes: number): number {
  if (sessionMinutes <= 25) return 3;
  if (sessionMinutes <= 35) return 4;
  if (sessionMinutes <= 50) return 5;
  return 6;
}

function pickExercises(
  pool: readonly Exercise[],
  preferredGroups: readonly MuscleGroup[],
  count: number,
  offset: number,
): Exercise[] {
  const ordered: Exercise[] = [];
  const seen = new Set<string>();

  for (const group of preferredGroups) {
    const matches = pool.filter((item) => item.muscleGroup === group && !seen.has(item.id));
    if (matches.length === 0) continue;
    const chosen = matches[offset % matches.length];
    ordered.push(chosen);
    seen.add(chosen.id);
    if (ordered.length >= count) return ordered;
  }

  for (const item of pool) {
    if (seen.has(item.id)) continue;
    ordered.push(item);
    seen.add(item.id);
    if (ordered.length >= count) return ordered;
  }

  return ordered;
}

/**
 * Builds 2–3 balanced starter WorkoutPlans from a user's Training Profile
 * using only allowed equipment and avoiding exercises flagged by limitations.
 */
export function generateStarterPlans(
  profile: FitnessProfile,
  library: readonly Exercise[] = EXERCISE_LIBRARY,
): WorkoutPlan[] {
  const allowedEquipment = new Set(['none', ...profile.equipment]);
  const equipmentPool = library.filter((item) => allowedEquipment.has(item.equipment));

  const excludedIds = new Set<string>();
  for (const lim of profile.limitations) {
    for (const id of EXCLUDED_BY_LIMITATION[lim] ?? []) excludedIds.add(id);
  }

  const safePool = equipmentPool.filter((item) => !excludedIds.has(item.id));
  const pool = safePool.length >= 2 ? safePool : equipmentPool.length > 0 ? equipmentPool : library;

  const days = Math.min(6, Math.max(2, Math.round(profile.daysPerWeek)));
  const weekdays = WEEKDAYS_BY_COUNT[days] ?? WEEKDAYS_BY_COUNT[3];
  const exerciseCount = maxExercisesFor(profile.sessionMinutes);
  const sets = setsFor(profile.level, profile.goal);
  const restSeconds = restFor(profile.goal);

  const toPlanExercises = (items: Exercise[]): PlanExercise[] =>
    items.map((item) => ({
      exerciseId: item.id,
      sets,
      target: targetFor(item, profile.goal, profile.level),
      restSeconds,
    }));

  if (days === 2) {
    return [
      {
        id: 'starter-full-body-a',
        name: 'Starter: Full Body A',
        weekdays: [weekdays[0]],
        exercises: toPlanExercises(pickExercises(pool, ['legs', 'chest', 'back', 'core', 'flexibility'], exerciseCount, 0)),
      },
      {
        id: 'starter-full-body-b',
        name: 'Starter: Full Body B',
        weekdays: [weekdays[1]],
        exercises: toPlanExercises(pickExercises(pool, ['legs', 'shoulders', 'arms', 'cardio', 'flexibility'], exerciseCount, 1)),
      },
    ];
  }

  if (days === 3) {
    return [
      {
        id: 'starter-full-body-a',
        name: 'Starter: Full Body A',
        weekdays: [weekdays[0]],
        exercises: toPlanExercises(pickExercises(pool, ['legs', 'chest', 'back', 'core', 'flexibility'], exerciseCount, 0)),
      },
      {
        id: 'starter-conditioning',
        name: 'Starter: Move & Core',
        weekdays: [weekdays[1]],
        exercises: toPlanExercises(pickExercises(pool, ['cardio', 'core', 'flexibility', 'legs', 'back'], exerciseCount, 0)),
      },
      {
        id: 'starter-full-body-b',
        name: 'Starter: Full Body B',
        weekdays: [weekdays[2]],
        exercises: toPlanExercises(pickExercises(pool, ['back', 'legs', 'shoulders', 'arms', 'flexibility'], exerciseCount, 1)),
      },
    ];
  }

  const slotA = weekdays.filter((_, i) => i % 3 === 0);
  const slotB = weekdays.filter((_, i) => i % 3 === 1);
  const slotC = weekdays.filter((_, i) => i % 3 === 2);

  return [
    {
      id: 'starter-strength-a',
      name: 'Starter: Strength A',
      weekdays: slotA,
      exercises: toPlanExercises(pickExercises(pool, ['chest', 'back', 'legs', 'arms', 'core'], exerciseCount, 0)),
    },
    {
      id: 'starter-strength-b',
      name: 'Starter: Strength B',
      weekdays: slotB,
      exercises: toPlanExercises(pickExercises(pool, ['legs', 'shoulders', 'back', 'core', 'flexibility'], exerciseCount, 1)),
    },
    {
      id: 'starter-conditioning',
      name: 'Starter: Move & Core',
      weekdays: slotC,
      exercises: toPlanExercises(pickExercises(pool, ['cardio', 'core', 'flexibility', 'legs', 'arms'], exerciseCount, 0)),
    },
  ];
}