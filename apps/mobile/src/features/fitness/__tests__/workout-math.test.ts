import { describe, expect, it } from '@jest/globals';

import { findExercise } from '../data/exercise-library';
import type { SessionExercise, WorkoutPlan } from '../fitness-types';
import { calculateVolumeKg, countCompletedSets, estimateCaloriesBurned, estimatePlanMinutes, formatSetTarget } from '../lib/workout-math';

describe('workout-math', () => {
  it('formats rep and time set targets', () => {
    const pushUp = findExercise('push-up')!;
    const superman = findExercise('superman')!;
    expect(formatSetTarget(pushUp, 12)).toBe('12 reps');
    expect(formatSetTarget(superman, 45)).toBe('45 s');
    expect(formatSetTarget(superman, 120)).toBe('2 min');
  });

  it('estimates plan duration with a 5-minute floor', () => {
    const tinyPlan: WorkoutPlan = {
      id: 'p1',
      name: 'Quick',
      weekdays: [],
      exercises: [{ exerciseId: 'push-up', sets: 1, target: 5, restSeconds: 10 }],
    };
    expect(estimatePlanMinutes(tinyPlan)).toBe(5);
  });

  it('counts completed sets and returns 0 calories when none done', () => {
    const exercises: SessionExercise[] = [
      {
        exerciseId: 'dumbbell-bench-press',
        restSeconds: 60,
        sets: [
          { value: 10, weightKg: 20, isDone: true },
          { value: 10, weightKg: 20, isDone: false },
        ],
      },
      {
        exerciseId: 'superman',
        restSeconds: 60,
        sets: [{ value: 30, weightKg: 0, isDone: true }],
      },
    ];
    expect(countCompletedSets(exercises)).toEqual({ done: 2, total: 3 });
    expect(calculateVolumeKg(exercises)).toBe(200);
    expect(estimateCaloriesBurned(exercises, 3600, 70)).toBe(Math.round(((5 + 3) / 2) * 70));

    const noneDone: SessionExercise[] = [{ exerciseId: 'push-up', restSeconds: 60, sets: [{ value: 10, weightKg: 0, isDone: false }] }];
    expect(estimateCaloriesBurned(noneDone, 1800, 70)).toBe(0);
  });
});
