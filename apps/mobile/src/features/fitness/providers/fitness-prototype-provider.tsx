import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';
import { getTodayKey } from '@/lib/dates';
import { createId } from '@/lib/mock-network';

import {
  ACTIVITY_KINDS,
  PROTOTYPE_ACTIVITIES,
  PROTOTYPE_GOALS,
  PROTOTYPE_PLANS,
  PROTOTYPE_SCHEDULE,
  PROTOTYPE_SESSIONS,
  PROTOTYPE_SESSIONS_DONE,
  type ActivityRecord,
  type FitnessGoal,
  type ScheduledWorkout,
  type SessionRecord,
} from '../data/prototype-data';
import type { WorkoutPlan } from '../fitness-types';

type ActiveWorkout = { plan: WorkoutPlan; startedAt: number };
export type NewActivity = Omit<ActivityRecord, 'id' | 'calories'>;

type FitnessPrototype = {
  plans: WorkoutPlan[];
  todaysPlan: WorkoutPlan;
  isTodayDone: boolean;
  sessionsDone: number;
  sessions: SessionRecord[];
  schedule: ScheduledWorkout[];
  activities: ActivityRecord[];
  goals: FitnessGoal[];
  /** The running workout, kept while its sheet is closed so it can be resumed. */
  activeWorkout: ActiveWorkout | null;
  /** Finished sets as "exerciseIndex-setIndex". */
  doneSets: ReadonlySet<string>;
  isWorkoutOpen: boolean;
  /** The workout just finished, shown as a summary until dismissed. */
  lastSession: SessionRecord | null;
  openWorkout: (plan: WorkoutPlan) => void;
  closeWorkout: () => void;
  toggleSet: (setKey: string) => void;
  finishWorkout: () => void;
  dismissSummary: () => void;
  deleteSession: (id: string) => void;
  savePlan: (plan: WorkoutPlan) => void;
  deletePlan: (id: string) => void;
  scheduleWorkout: (workout: Omit<ScheduledWorkout, 'id'>) => void;
  unscheduleWorkout: (id: string) => void;
  saveActivity: (activity: NewActivity, weightKg: number, id?: string) => void;
  deleteActivity: (id: string) => void;
  saveGoal: (goal: FitnessGoal) => void;
  deleteGoal: (id: string) => void;
};

const FitnessPrototypeContext = createContext<FitnessPrototype | null>(null);
const sample = <T,>(items: readonly T[]): T[] => (SHOW_PROTOTYPE_DATA ? [...items] : []);

/** In-memory fitness state shared by Home and Fitness for the UI prototype. Nothing is saved. */
export function FitnessPrototypeProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<WorkoutPlan[]>(() => [...PROTOTYPE_PLANS]);
  const [sessionsDone, setSessionsDone] = useState(SHOW_PROTOTYPE_DATA ? PROTOTYPE_SESSIONS_DONE : 0);
  const [isTodayDone, setTodayDone] = useState(false);
  const [sessions, setSessions] = useState(() => sample(PROTOTYPE_SESSIONS));
  const [schedule, setSchedule] = useState(() => sample(PROTOTYPE_SCHEDULE));
  const [activities, setActivities] = useState(() => sample(PROTOTYPE_ACTIVITIES));
  const [goals, setGoals] = useState(() => sample(PROTOTYPE_GOALS));
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(null);
  const [doneSets, setDoneSets] = useState<ReadonlySet<string>>(new Set());
  const [isWorkoutOpen, setWorkoutOpen] = useState(false);
  const [lastSession, setLastSession] = useState<SessionRecord | null>(null);

  const value = useMemo<FitnessPrototype>(() => {
    const todaysPlan = plans.find((plan) => plan.id === PROTOTYPE_PLANS[0].id) ?? plans[0] ?? PROTOTYPE_PLANS[0];
    return {
      plans,
      todaysPlan,
      isTodayDone,
      sessionsDone,
      sessions,
      schedule,
      activities,
      goals,
      activeWorkout,
      doneSets,
      isWorkoutOpen,
      lastSession,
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
        if (!activeWorkout) return;
        const { plan, startedAt } = activeWorkout;
        const durationSeconds = Math.max(60, Math.round((Date.now() - startedAt) / 1000));
        const session: SessionRecord = {
          id: createId('session'),
          planName: plan.name,
          date: getTodayKey(),
          durationSeconds,
          setsDone: doneSets.size,
          setsTotal: plan.exercises.reduce((sum, exercise) => sum + exercise.sets, 0),
          // About 5 kcal a minute for a mixed strength session; the real figure comes from MET values.
          calories: Math.round((durationSeconds / 60) * 5 + doneSets.size * 4),
          records: doneSets.size >= 3 ? ['Dumbbell bench press 25 kg × 6'] : [],
        };
        setSessions((current) => [session, ...current]);
        setLastSession(session);
        setSessionsDone((count) => count + 1);
        if (plan.id === todaysPlan.id) setTodayDone(true);
        setActiveWorkout(null);
        setDoneSets(new Set());
        setWorkoutOpen(false);
      },
      dismissSummary: () => setLastSession(null),
      deleteSession: (id) => setSessions((current) => current.filter((session) => session.id !== id)),
      savePlan: (plan) =>
        setPlans((current) => (current.some((item) => item.id === plan.id) ? current.map((item) => (item.id === plan.id ? plan : item)) : [...current, plan])),
      deletePlan: (id) => {
        setPlans((current) => current.filter((plan) => plan.id !== id));
        setSchedule((current) => current.filter((workout) => workout.planId !== id));
      },
      scheduleWorkout: (workout) => setSchedule((current) => [...current, { ...workout, id: createId('scheduled') }]),
      unscheduleWorkout: (id) => setSchedule((current) => current.filter((workout) => workout.id !== id)),
      saveActivity: (activity, weightKg, id) => {
        const metValue = ACTIVITY_KINDS.find((option) => option.value === activity.kind)?.metValue ?? 5;
        const record: ActivityRecord = { ...activity, id: id ?? createId('activity'), calories: Math.round((metValue * weightKg * activity.minutes) / 60) };
        setActivities((current) =>
          (id ? current.map((item) => (item.id === id ? record : item)) : [record, ...current]).sort((first, second) => second.date.localeCompare(first.date)),
        );
      },
      deleteActivity: (id) => setActivities((current) => current.filter((activity) => activity.id !== id)),
      saveGoal: (goal) =>
        setGoals((current) => (current.some((item) => item.id === goal.id) ? current.map((item) => (item.id === goal.id ? goal : item)) : [...current, goal])),
      deleteGoal: (id) => setGoals((current) => current.filter((goal) => goal.id !== id)),
    };
  }, [plans, isTodayDone, sessionsDone, sessions, schedule, activities, goals, activeWorkout, doneSets, isWorkoutOpen, lastSession]);

  return <FitnessPrototypeContext value={value}>{children}</FitnessPrototypeContext>;
}

export function useFitnessPrototype(): FitnessPrototype {
  const value = use(FitnessPrototypeContext);
  if (!value) throw new Error('useFitnessPrototype must be used inside <FitnessPrototypeProvider>.');
  return value;
}
