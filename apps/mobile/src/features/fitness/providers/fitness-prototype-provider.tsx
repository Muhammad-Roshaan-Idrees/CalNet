import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';
import { createId } from '@/lib/mock-network';

import {
  ACTIVITY_KINDS,
  PROTOTYPE_ACTIVITIES,
  PROTOTYPE_PLANS,
  PROTOTYPE_SESSIONS_DONE,
  type ActivityKind,
  type ActivityRecord,
} from '../data/prototype-data';
import type { WorkoutPlan } from '../fitness-types';

type ActiveWorkout = { plan: WorkoutPlan; startedAt: number };

type FitnessPrototype = {
  todaysPlan: WorkoutPlan;
  isTodayDone: boolean;
  sessionsDone: number;
  activities: ActivityRecord[];
  /** The running workout, kept while its sheet is closed so it can be resumed. */
  activeWorkout: ActiveWorkout | null;
  /** Finished sets as "exerciseIndex-setIndex". */
  doneSets: ReadonlySet<string>;
  isWorkoutOpen: boolean;
  openWorkout: (plan: WorkoutPlan) => void;
  closeWorkout: () => void;
  toggleSet: (setKey: string) => void;
  finishWorkout: () => void;
  addActivity: (kind: ActivityKind, minutes: number, weightKg: number) => void;
};

const FitnessPrototypeContext = createContext<FitnessPrototype | null>(null);

/** In-memory state shared by Home and Fitness for the UI prototype. Nothing is saved. */
export function FitnessPrototypeProvider({ children }: { children: ReactNode }) {
  const [sessionsDone, setSessionsDone] = useState(SHOW_PROTOTYPE_DATA ? PROTOTYPE_SESSIONS_DONE : 0);
  const [isTodayDone, setTodayDone] = useState(false);
  const [activities, setActivities] = useState<ActivityRecord[]>(SHOW_PROTOTYPE_DATA ? [...PROTOTYPE_ACTIVITIES] : []);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(null);
  const [doneSets, setDoneSets] = useState<ReadonlySet<string>>(new Set());
  const [isWorkoutOpen, setWorkoutOpen] = useState(false);

  const value = useMemo<FitnessPrototype>(
    () => ({
      todaysPlan: PROTOTYPE_PLANS[0],
      isTodayDone,
      sessionsDone,
      activities,
      activeWorkout,
      doneSets,
      isWorkoutOpen,
      openWorkout: (plan) => {
        if (activeWorkout?.plan.id !== plan.id) {
          setActiveWorkout({ plan, startedAt: Date.now() });
          setDoneSets(new Set());
        }
        setWorkoutOpen(true);
      },
      closeWorkout: () => setWorkoutOpen(false),
      toggleSet: (setKey) =>
        setDoneSets((current) => {
          const next = new Set(current);
          if (!next.delete(setKey)) next.add(setKey);
          return next;
        }),
      finishWorkout: () => {
        setSessionsDone((count) => count + 1);
        if (activeWorkout?.plan.id === PROTOTYPE_PLANS[0].id) setTodayDone(true);
        setActiveWorkout(null);
        setDoneSets(new Set());
        setWorkoutOpen(false);
      },
      addActivity: (kind, minutes, weightKg) => {
        const metValue = ACTIVITY_KINDS.find((option) => option.value === kind)?.metValue ?? 4;
        const calories = Math.round((metValue * weightKg * minutes) / 60);
        setActivities((current) => [{ id: createId('activity'), kind, minutes, calories, dayLabel: 'Today' }, ...current]);
      },
    }),
    [activeWorkout, activities, doneSets, isTodayDone, isWorkoutOpen, sessionsDone],
  );

  return <FitnessPrototypeContext value={value}>{children}</FitnessPrototypeContext>;
}

export function useFitnessPrototype(): FitnessPrototype {
  const value = use(FitnessPrototypeContext);
  if (!value) throw new Error('useFitnessPrototype must be used inside <FitnessPrototypeProvider>.');
  return value;
}
