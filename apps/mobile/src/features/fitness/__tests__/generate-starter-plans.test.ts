import { describe, expect, it } from '@jest/globals';

import { EXERCISE_LIBRARY } from '../data/exercise-library';
import type { FitnessProfile } from '../data/prototype-data';
import { generateStarterPlans } from '../lib/generate-starter-plans';

const BASE_PROFILE: FitnessProfile = {
  goal: 'get-fitter',
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: [],
  level: 'intermediate',
  limitations: [],
  notes: '',
};

describe('generateStarterPlans', () => {
  it('assigns exactly daysPerWeek weekdays across generated plans', () => {
    for (const days of [2, 3, 4, 5, 6]) {
      const plans = generateStarterPlans({ ...BASE_PROFILE, daysPerWeek: days });
      const totalDays = plans.reduce((sum, plan) => sum + plan.weekdays.length, 0);
      expect(totalDays).toBe(days);
      plans.forEach((plan) => expect(plan.exercises.length).toBeGreaterThan(0));
    }
  });

  it('uses only bodyweight exercises when no equipment is selected', () => {
    const plans = generateStarterPlans({ ...BASE_PROFILE, equipment: [] });
    const byId = new Map(EXERCISE_LIBRARY.map((item) => [item.id, item]));
    for (const plan of plans) {
      for (const ex of plan.exercises) {
        expect(byId.get(ex.exerciseId)?.equipment).toBe('none');
      }
    }
  });

  it('excludes exercises flagged by lower-back and shoulder limitations', () => {
    const plans = generateStarterPlans({
      ...BASE_PROFILE,
      equipment: ['dumbbells'],
      limitations: ['lower-back', 'shoulders'],
    });
    const ids = plans.flatMap((plan) => plan.exercises.map((ex) => ex.exerciseId));
    expect(ids).not.toContain('shoulder-press');
    expect(ids).not.toContain('lateral-raise');
    expect(ids).not.toContain('push-up');
    expect(ids).not.toContain('bent-over-row');
    expect(ids).not.toContain('superman');
    expect(ids).not.toContain('goblet-squat');
  });

  it('never returns empty plans even with all limitations selected', () => {
    const plans = generateStarterPlans({
      ...BASE_PROFILE,
      limitations: ['knees', 'lower-back', 'shoulders', 'wrists'],
    });
    expect(plans.length).toBe(3);
    plans.forEach((plan) => expect(plan.exercises.length).toBeGreaterThan(0));
  });

  it('tunes rest period by training goal', () => {
    const muscle = generateStarterPlans({ ...BASE_PROFILE, goal: 'build-muscle' });
    const fatLoss = generateStarterPlans({ ...BASE_PROFILE, goal: 'lose-fat' });
    expect(muscle[0].exercises[0].restSeconds).toBe(90);
    expect(fatLoss[0].exercises[0].restSeconds).toBe(45);
  });
});