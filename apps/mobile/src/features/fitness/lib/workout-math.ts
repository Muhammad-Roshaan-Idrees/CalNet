import { findExercise } from '../data/exercise-library';
import type { Exercise, PlanExercise, SessionExercise, WorkoutPlan } from '../fitness-types';

/** Rough seconds of work per rep, used for duration estimates only. */
const SECONDS_PER_REP = 3;

export function formatSetTarget(exercise: Exercise, target: number): string {
  if (exercise.measure === 'reps') return `${target} reps`;
  return target >= 60 ? `${Math.round(target / 60)} min` : `${target} s`;
}

export function estimatePlanMinutes(plan: WorkoutPlan): number {
  const seconds = plan.exercises.reduce((total, planExercise) => total + estimateExerciseSeconds(planExercise), 0);
  return Math.max(5, Math.round(seconds / 60));
}

function estimateExerciseSeconds(planExercise: PlanExercise): number {
  const exercise = findExercise(planExercise.exerciseId);
  const workSeconds = exercise?.measure === 'time' ? planExercise.target : planExercise.target * SECONDS_PER_REP;
  return planExercise.sets * (workSeconds + planExercise.restSeconds);
}

/**
 * Calories ≈ MET × body weight (kg) × hours, split across exercises by completed sets.
 * Standard estimate; shown to the user as approximate.
 */
export function estimateCaloriesBurned(
  exercises: readonly SessionExercise[],
  durationSeconds: number,
  bodyWeightKg: number,
): number {
  const completed = exercises.map((sessionExercise) => ({
    metValue: findExercise(sessionExercise.exerciseId)?.metValue ?? 4,
    doneSets: sessionExercise.sets.filter((set) => set.isDone).length,
  }));
  const totalDoneSets = completed.reduce((total, item) => total + item.doneSets, 0);
  if (totalDoneSets === 0) return 0;

  const averageMet = completed.reduce((total, item) => total + item.metValue * item.doneSets, 0) / totalDoneSets;
  return Math.round(averageMet * bodyWeightKg * (durationSeconds / 3600));
}

export function countCompletedSets(exercises: readonly SessionExercise[]): { done: number; total: number } {
  return exercises.reduce(
    (count, sessionExercise) => ({
      done: count.done + sessionExercise.sets.filter((set) => set.isDone).length,
      total: count.total + sessionExercise.sets.length,
    }),
    { done: 0, total: 0 },
  );
}

/** Total weight moved (kg × reps) across completed rep-based sets. */
export function calculateVolumeKg(exercises: readonly SessionExercise[]): number {
  return exercises.reduce((total, sessionExercise) => {
    if (findExercise(sessionExercise.exerciseId)?.measure !== 'reps') return total;
    return (
      total +
      sessionExercise.sets.filter((set) => set.isDone).reduce((sum, set) => sum + set.value * set.weightKg, 0)
    );
  }, 0);
}
