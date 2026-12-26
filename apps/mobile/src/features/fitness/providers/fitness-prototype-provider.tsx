import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useToast } from '@/components/ui';
import { addDaysToKey, fromDateKey, getTodayKey, getWeekdayIndex } from '@/lib/dates';
import { supabase } from '@/lib/supabase/client';
import { createUuid } from '@/lib/uuid';

import {
  commitWorkoutDelete,
  commitWorkoutSave,
  hasPendingWorkouts,
  readCachedFitness,
  writeCachedFitness,
} from '../api/fitness-offline';
import {
  ACTIVITY_KINDS,
  type ActivityKind,
  type ActivityRecord,
  type BodyMeasurement,
  type FitnessGoal,
  type FitnessProfile,
  type GoalKind,
  type ScheduledWorkout,
  type SessionRecord,
} from '../data/prototype-data';
import type { Equipment, Weekday, WorkoutPlan } from '../fitness-types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const asUuid = (id: string | null | undefined) => (id && UUID_RE.test(id) ? id : null);

type ActiveWorkout = { plan: WorkoutPlan; startedAt: number };
export type NewActivity = Omit<ActivityRecord, 'id' | 'calories'>;
export type WeighIn = { date: string; kg: number };

type FitnessPrototype = {
  plans: WorkoutPlan[];
  todaysPlan: WorkoutPlan | null;
  isTodayDone: boolean;
  sessionsDone: number;
  sessions: SessionRecord[];
  schedule: ScheduledWorkout[];
  activities: ActivityRecord[];
  goals: FitnessGoal[];
  activeWorkout: ActiveWorkout | null;
  doneSets: ReadonlySet<string>;
  isWorkoutOpen: boolean;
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
  fitnessProfile: FitnessProfile | null;
  saveFitnessProfile: (profile: FitnessProfile) => void;
  weighIns: WeighIn[];
  logWeight: (kg: number) => void;
  measurements: BodyMeasurement[];
  saveMeasurement: (measurement: Omit<BodyMeasurement, 'id' | 'date'>) => void;
  recordWorkout: (planName: string, minutes: number, date: string) => void;
  getBurnedCalories: (date: string) => number;
};

const FitnessPrototypeContext = createContext<FitnessPrototype | null>(null);

function toDateKey(iso: string): string {
  return iso.slice(0, 10);
}

/** Supabase-backed fitness state shared by Home and Fitness, with offline cache + workout outbox. */
export function FitnessPrototypeProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [fitnessProfile, setFitnessProfile] = useState<FitnessProfile | null>(null);
  const [weighIns, setWeighIns] = useState<WeighIn[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [schedule, setSchedule] = useState<ScheduledWorkout[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(null);
  const [doneSets, setDoneSets] = useState<ReadonlySet<string>>(new Set());
  const [isWorkoutOpen, setWorkoutOpen] = useState(false);
  const [lastSession, setLastSession] = useState<SessionRecord | null>(null);

  const cacheRef = useRef({
    plans: [] as WorkoutPlan[],
    sessions: [] as SessionRecord[],
    schedule: [] as ScheduledWorkout[],
    activities: [] as ActivityRecord[],
    goals: [] as FitnessGoal[],
  });

  useEffect(() => {
    cacheRef.current = { plans, sessions, schedule, activities, goals };
  }, [plans, sessions, schedule, activities, goals]);

  const persistCache = useCallback(async (userId: string, override?: Partial<typeof cacheRef.current>) => {
    const next = { ...cacheRef.current, ...override };
    await writeCachedFitness(userId, next);
  }, []);

  const loadAll = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session?.user ?? null;
    if (!user) {
      setFitnessProfile(null);
      setWeighIns([]);
      setMeasurements([]);
      setPlans([]);
      setSessions([]);
      setSchedule([]);
      setActivities([]);
      setGoals([]);
      return;
    }

    const cached = await readCachedFitness(user.id);
    if (cached) {
      if (cacheRef.current.plans.length === 0 && cached.plans.length > 0) setPlans(cached.plans as WorkoutPlan[]);
      if (cacheRef.current.sessions.length === 0 && cached.sessions.length > 0) setSessions(cached.sessions as SessionRecord[]);
      if (cacheRef.current.schedule.length === 0 && Array.isArray(cached.schedule) && cached.schedule.length > 0) {
        setSchedule(cached.schedule as ScheduledWorkout[]);
      }
      if (cacheRef.current.activities.length === 0 && Array.isArray(cached.activities) && cached.activities.length > 0) {
        setActivities(cached.activities as ActivityRecord[]);
      }
      if (cacheRef.current.goals.length === 0 && Array.isArray(cached.goals) && cached.goals.length > 0) {
        setGoals(cached.goals as FitnessGoal[]);
      }
    }

    const pendingWorkouts = await hasPendingWorkouts(user.id);
    const [
      { data: profileRow },
      { data: planRows },
      { data: planExRows },
      { data: scheduleRows },
      { data: sessionRows },
      { data: setRows },
      { data: activityRows },
      { data: goalRows },
      { data: measRows },
    ] = await Promise.all([
      supabase.from('fit_profiles').select('*').eq('user_id', user.id).maybeSingle(),
      supabase.from('fit_plans').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
      supabase.from('fit_plan_exercises').select('*').eq('user_id', user.id).order('position', { ascending: true }),
      supabase.from('fit_schedule').select('*').eq('user_id', user.id).order('scheduled_date', { ascending: true }),
      supabase.from('fit_sessions').select('*').eq('user_id', user.id).order('session_date', { ascending: false }).limit(200),
      supabase.from('fit_session_sets').select('session_id, is_done').eq('user_id', user.id),
      supabase.from('fit_activities').select('*').eq('user_id', user.id).order('activity_date', { ascending: false }).limit(200),
      supabase.from('fit_goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('body_measurements').select('*').eq('user_id', user.id).order('recorded_at', { ascending: true }).limit(200),
    ]);

    if (profileRow) {
      setFitnessProfile({
        goal: profileRow.goal as FitnessProfile['goal'],
        level: profileRow.level as FitnessProfile['level'],
        daysPerWeek: Number(profileRow.days_per_week),
        sessionMinutes: Number(profileRow.session_minutes),
        equipment: (profileRow.equipment ?? []) as Equipment[],
        limitations: (profileRow.limitations ?? []) as FitnessProfile['limitations'],
        notes: profileRow.notes ?? '',
      });
    } else if (!cached) {
      setFitnessProfile(null);
    }

    let nextPlans = cacheRef.current.plans;
    if (Array.isArray(planRows)) {
      const exByPlan = new Map<string, any[]>();
      if (Array.isArray(planExRows)) {
        for (const ex of planExRows) {
          const list = exByPlan.get(ex.plan_id) ?? [];
          list.push(ex);
          exByPlan.set(ex.plan_id, list);
        }
      }
      nextPlans = planRows.map((p: any) => ({
        id: p.id,
        name: p.name,
        weekdays: (p.weekdays ?? []) as Weekday[],
        exercises: (exByPlan.get(p.id) ?? []).map((ex: any) => ({
          exerciseId: ex.exercise_slug,
          sets: Number(ex.sets),
          target: Number(ex.target),
          restSeconds: Number(ex.rest_seconds),
        })),
      }));
      setPlans(nextPlans);
    }

    let nextSchedule = cacheRef.current.schedule;
    if (Array.isArray(scheduleRows)) {
      nextSchedule = scheduleRows.map((s: any) => ({
        id: s.id,
        planId: s.plan_id,
        date: s.scheduled_date,
        startMinutes: Number(s.start_minutes),
      }));
      setSchedule(nextSchedule);
    }

    let nextSessions = cacheRef.current.sessions;
    if (!pendingWorkouts && Array.isArray(sessionRows)) {
      const counts = new Map<string, { done: number; total: number }>();
      if (Array.isArray(setRows)) {
        for (const st of setRows) {
          const entry = counts.get(st.session_id) ?? { done: 0, total: 0 };
          entry.total += 1;
          if (st.is_done) entry.done += 1;
          counts.set(st.session_id, entry);
        }
      }
      nextSessions = sessionRows.map((s: any) => {
        const stat = counts.get(s.id) ?? { done: 0, total: 0 };
        return {
          id: s.id,
          planName: s.plan_name,
          date: s.session_date,
          durationSeconds: Number(s.duration_seconds ?? 0),
          setsDone: stat.done,
          setsTotal: stat.total,
          calories: Number(s.calories ?? 0),
          records: [],
        };
      });
      setSessions(nextSessions);
    }

    let nextActivities = cacheRef.current.activities;
    if (Array.isArray(activityRows)) {
      nextActivities = activityRows.map((a: any) => ({
        id: a.id,
        kind: a.kind as ActivityKind,
        name: a.name ?? undefined,
        minutes: Number(a.minutes),
        distanceKm: a.distance_km == null ? null : Number(a.distance_km),
        calories: Number(a.calories ?? 0),
        date: a.activity_date,
      }));
      setActivities(nextActivities);
    }

    let nextGoals = cacheRef.current.goals;
    if (Array.isArray(goalRows)) {
      nextGoals = goalRows.map((g: any) => ({
        id: g.id,
        kind: g.kind as GoalKind,
        title: g.title,
        start: Number(g.start_value ?? 0),
        current: Number(g.current_value ?? 0),
        target: Number(g.target_value),
        targetDate: g.target_date ?? null,
        status: g.status === 'paused' ? 'paused' : 'active',
      }));
      setGoals(nextGoals);
    }

    if (Array.isArray(measRows)) {
      const nextWeighIns: WeighIn[] = [];
      const nextBody: BodyMeasurement[] = [];
      for (const m of measRows as any[]) {
        const date = toDateKey(m.recorded_at);
        if (m.weight_kg != null) nextWeighIns.push({ date, kg: Number(m.weight_kg) });
        if (m.waist_cm != null || m.hips_cm != null || m.arm_cm != null) {
          nextBody.push({
            id: m.id,
            date,
            waistCm: m.waist_cm == null ? null : Number(m.waist_cm),
            hipsCm: m.hips_cm == null ? null : Number(m.hips_cm),
            armCm: m.arm_cm == null ? null : Number(m.arm_cm),
          });
        }
      }
      setWeighIns(nextWeighIns);
      setMeasurements(nextBody);
    }

    await persistCache(user.id, {
      plans: nextPlans,
      sessions: nextSessions,
      schedule: nextSchedule,
      activities: nextActivities,
      goals: nextGoals,
    });
  }, [persistCache]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadAll();
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) void loadAll();
      else void loadAll();
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadAll]);

  const value = useMemo<FitnessPrototype>(() => {
    const today = getTodayKey();
    const weekStart = addDaysToKey(today, -6);
    const scheduledToday = schedule.find((item) => item.date === today);
    const todayWeekday = getWeekdayIndex(fromDateKey(today)) as Weekday;
    const todaysPlan =
      (scheduledToday ? plans.find((plan) => plan.id === scheduledToday.planId) : undefined) ??
      plans.find((plan) => plan.weekdays.includes(todayWeekday)) ??
      null;
    const sessionsDone = sessions.filter((s) => s.date >= weekStart && s.date <= today).length;
    const isTodayDone = sessions.some((s) => s.date === today);

    const persistPlan = async (plan: WorkoutPlan, planId: string) => {
      const { error } = await supabase.rpc('save_fit_plan', {
        p_plan_id: planId,
        p_name: plan.name.trim(),
        p_weekdays: plan.weekdays,
        p_exercises: plan.exercises.map((ex) => ({
          id: createUuid(),
          exercise_slug: ex.exerciseId,
          exercise_name: ex.exerciseId.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          sets: ex.sets,
          target: ex.target,
          rest_seconds: ex.restSeconds,
        })),
      });
      return !error;
    };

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
        const endedAt = Date.now();
        const durationSeconds = Math.max(60, Math.round((endedAt - startedAt) / 1000));
        const sessionId = createUuid();
        const setsTotal = plan.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
        const calories = Math.round((durationSeconds / 60) * 5 + doneSets.size * 4);
        const session: SessionRecord = {
          id: sessionId,
          planName: plan.name,
          date: today,
          durationSeconds,
          setsDone: doneSets.size,
          setsTotal,
          calories,
          records: [],
        };
        const finishedSets = new Set(doneSets);
        const nextSessions = [session, ...cacheRef.current.sessions];
        setSessions(nextSessions);
        setLastSession(session);
        setActiveWorkout(null);
        setDoneSets(new Set());
        setWorkoutOpen(false);

        void (async () => {
          const {
            data: { session: authSession },
          } = await supabase.auth.getSession();
          const user = authSession?.user;
          if (!user) return;
          await persistCache(user.id, { sessions: nextSessions });

          const sessionRow: Record<string, unknown> = {
            id: sessionId,
            user_id: user.id,
            plan_id: asUuid(plan.id),
            plan_name: plan.name.slice(0, 60),
            session_date: today,
            started_at: new Date(startedAt).toISOString(),
            ended_at: new Date(endedAt).toISOString(),
            duration_seconds: durationSeconds,
            calories,
            status: 'completed',
          };

          const setRows: Record<string, unknown>[] = [];
          plan.exercises.forEach((ex, exIndex) => {
            for (let s = 0; s < ex.sets; s += 1) {
              setRows.push({
                id: createUuid(),
                user_id: user.id,
                session_id: sessionId,
                exercise_slug: ex.exerciseId,
                exercise_name: ex.exerciseId.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
                set_number: s + 1,
                reps: ex.target,
                is_done: finishedSets.has(`${exIndex}-${s}`),
              });
            }
          });

          try {
            const result = await commitWorkoutSave(user.id, sessionId, sessionRow, setRows);
            if (result.status === 'saved') toast.success('Workout saved');
            else if (result.status === 'queued') toast.info('Saved on device');
            else {
              toast.error('Could not save workout.');
              void loadAll();
            }
          } catch {
            toast.error('Could not save workout. Please try again.');
            void loadAll();
          }
        })();
      },
      dismissSummary: () => setLastSession(null),
      deleteSession: (id) => {
        const nextSessions = cacheRef.current.sessions.filter((session) => session.id !== id);
        setSessions(nextSessions);
        if (asUuid(id)) {
          void (async () => {
            const {
              data: { session: authSession },
            } = await supabase.auth.getSession();
            const user = authSession?.user;
            if (!user) return;
            await persistCache(user.id, { sessions: nextSessions });
            const result = await commitWorkoutDelete(user.id, id);
            if (result.status === 'saved') toast.success('Workout deleted');
            else if (result.status === 'queued') toast.info('Removed on device');
            else {
              toast.error('Could not delete workout.');
              void loadAll();
            }
          })();
        }
      },
      savePlan: (plan) => {
        const id = asUuid(plan.id) ?? createUuid();
        const normalized: WorkoutPlan = { ...plan, id };
        const nextPlans = cacheRef.current.plans.some((item) => item.id === id)
          ? cacheRef.current.plans.map((item) => (item.id === id ? normalized : item))
          : [...cacheRef.current.plans, normalized];
        setPlans(nextPlans);
        void (async () => {
          const {
            data: { session: authSession },
          } = await supabase.auth.getSession();
          if (authSession?.user) await persistCache(authSession.user.id, { plans: nextPlans });
          const ok = await persistPlan(normalized, id);
          if (!ok) {
            toast.error('Could not save workout plan.');
            void loadAll();
          } else {
            toast.success('Workout plan saved');
          }
        })();
      },
      deletePlan: (id) => {
        const nextPlans = cacheRef.current.plans.filter((plan) => plan.id !== id);
        const nextSchedule = cacheRef.current.schedule.filter((workout) => workout.planId !== id);
        setPlans(nextPlans);
        setSchedule(nextSchedule);
        if (asUuid(id)) {
          void (async () => {
            const {
              data: { session: authSession },
            } = await supabase.auth.getSession();
            if (authSession?.user) await persistCache(authSession.user.id, { plans: nextPlans, schedule: nextSchedule });
            const { error } = await supabase.from('fit_plans').delete().eq('id', id);
            if (error) {
              toast.error('Could not delete workout plan.');
              void loadAll();
            } else {
              toast.success('Workout plan deleted');
            }
          })();
        }
      },
      scheduleWorkout: (workout) => {
        const id = createUuid();
        const targetPlanId = asUuid(workout.planId);
        if (!targetPlanId) {
          toast.error('Save the workout plan before scheduling it.');
          return;
        }
        const created: ScheduledWorkout = { ...workout, id, planId: targetPlanId };
        const nextSchedule = [...cacheRef.current.schedule, created];
        setSchedule(nextSchedule);
        void (async () => {
          const {
            data: { session: authSession },
          } = await supabase.auth.getSession();
          const user = authSession?.user;
          if (!user) return;
          await persistCache(user.id, { schedule: nextSchedule });
          const { error } = await supabase.from('fit_schedule').insert({
            id,
            user_id: user.id,
            plan_id: targetPlanId,
            scheduled_date: workout.date,
            start_minutes: workout.startMinutes,
            duration_minutes: 30,
          });
          if (error) {
            toast.error('Could not schedule workout.');
            void loadAll();
          } else {
            toast.success('Workout scheduled');
          }
        })();
      },
      unscheduleWorkout: (id) => {
        const nextSchedule = cacheRef.current.schedule.filter((workout) => workout.id !== id);
        setSchedule(nextSchedule);
        if (asUuid(id)) {
          void (async () => {
            const {
              data: { session: authSession },
            } = await supabase.auth.getSession();
            if (authSession?.user) await persistCache(authSession.user.id, { schedule: nextSchedule });
            const { error } = await supabase.from('fit_schedule').delete().eq('id', id);
            if (error) {
              toast.error('Could not remove scheduled workout.');
              void loadAll();
            } else {
              toast.success('Removed from schedule');
            }
          })();
        }
      },
      saveActivity: (activity, weightKg, id) => {
        const metValue = ACTIVITY_KINDS.find((option) => option.value === activity.kind)?.metValue ?? 5;
        const recordId = asUuid(id) ?? createUuid();
        const record: ActivityRecord = {
          ...activity,
          id: recordId,
          calories: Math.round((metValue * weightKg * activity.minutes) / 60),
        };
        const nextActivities = (
          id ? cacheRef.current.activities.map((item) => (item.id === id ? record : item)) : [record, ...cacheRef.current.activities]
        ).sort((first, second) => second.date.localeCompare(first.date));
        setActivities(nextActivities);
        void (async () => {
          const {
            data: { session: authSession },
          } = await supabase.auth.getSession();
          const user = authSession?.user;
          if (!user) return;
          await persistCache(user.id, { activities: nextActivities });
          const { error } = await supabase.from('fit_activities').upsert({
            id: record.id,
            user_id: user.id,
            kind: record.kind,
            name: record.kind === 'other' ? (record.name?.trim() || 'Other activity') : (record.name ?? null),
            activity_date: record.date,
            minutes: record.minutes,
            distance_km: record.distanceKm,
            calories: record.calories,
          });
          if (error) {
            toast.error('Could not save activity.');
            void loadAll();
          } else {
            toast.success('Activity saved');
          }
        })();
      },
      deleteActivity: (id) => {
        const nextActivities = cacheRef.current.activities.filter((activity) => activity.id !== id);
        setActivities(nextActivities);
        if (asUuid(id)) {
          void (async () => {
            const {
              data: { session: authSession },
            } = await supabase.auth.getSession();
            if (authSession?.user) await persistCache(authSession.user.id, { activities: nextActivities });
            const { error } = await supabase.from('fit_activities').delete().eq('id', id);
            if (error) {
              toast.error('Could not delete activity.');
              void loadAll();
            } else {
              toast.success('Activity deleted');
            }
          })();
        }
      },
      saveGoal: (goal) => {
        const id = asUuid(goal.id) ?? createUuid();
        const normalized: FitnessGoal = { ...goal, id };
        const nextGoals = cacheRef.current.goals.some((item) => item.id === id)
          ? cacheRef.current.goals.map((item) => (item.id === id ? normalized : item))
          : [normalized, ...cacheRef.current.goals];
        setGoals(nextGoals);
        void (async () => {
          const {
            data: { session: authSession },
          } = await supabase.auth.getSession();
          const user = authSession?.user;
          if (!user) return;
          await persistCache(user.id, { goals: nextGoals });
          const { error } = await supabase.from('fit_goals').upsert({
            id: normalized.id,
            user_id: user.id,
            kind: normalized.kind,
            title: normalized.title.trim(),
            start_value: normalized.start,
            current_value: normalized.current,
            target_value: normalized.target,
            target_date: normalized.targetDate,
            status: normalized.status,
          });
          if (error) {
            toast.error('Could not save goal.');
            void loadAll();
          } else {
            toast.success('Goal saved');
          }
        })();
      },
      deleteGoal: (id) => {
        const nextGoals = cacheRef.current.goals.filter((goal) => goal.id !== id);
        setGoals(nextGoals);
        if (asUuid(id)) {
          void (async () => {
            const {
              data: { session: authSession },
            } = await supabase.auth.getSession();
            if (authSession?.user) await persistCache(authSession.user.id, { goals: nextGoals });
            const { error } = await supabase.from('fit_goals').delete().eq('id', id);
            if (error) {
              toast.error('Could not delete goal.');
              void loadAll();
            } else {
              toast.success('Goal deleted');
            }
          })();
        }
      },
      fitnessProfile,
      saveFitnessProfile: (profile) => {
        setFitnessProfile(profile);
        void (async () => {
          const {
            data: { session: authSession },
          } = await supabase.auth.getSession();
          const user = authSession?.user;
          if (!user) return;
          const { error } = await supabase.from('fit_profiles').upsert({
            user_id: user.id,
            goal: profile.goal,
            level: profile.level,
            days_per_week: profile.daysPerWeek,
            session_minutes: profile.sessionMinutes,
            equipment: profile.equipment,
            limitations: profile.limitations,
            notes: profile.notes?.trim() || null,
          });
          if (error) {
            toast.error('Could not save training profile.');
            void loadAll();
          } else {
            toast.success('Training profile saved');
          }
        })();
      },
      weighIns,
      logWeight: (kg) => {
        setWeighIns((current) => [...current.filter((item) => item.date !== today), { date: today, kg }]);
        void (async () => {
          const {
            data: { session: authSession },
          } = await supabase.auth.getSession();
          const user = authSession?.user;
          if (!user) return;
          const { error } = await supabase.from('body_measurements').insert({
            id: createUuid(),
            user_id: user.id,
            weight_kg: kg,
            source: 'log',
          } as any);
          if (error) {
            toast.error('Could not log weight.');
            void loadAll();
          } else {
            toast.success('Weight logged');
          }
        })();
      },
      measurements,
      saveMeasurement: (measurement) => {
        const id = createUuid();
        setMeasurements((current) => [...current.filter((item) => item.date !== today), { ...measurement, id, date: today }]);
        void (async () => {
          const {
            data: { session: authSession },
          } = await supabase.auth.getSession();
          const user = authSession?.user;
          if (!user) return;
          const { error } = await supabase.from('body_measurements').insert({
            id,
            user_id: user.id,
            waist_cm: measurement.waistCm,
            hips_cm: measurement.hipsCm,
            arm_cm: measurement.armCm,
            source: 'log',
          } as any);
          if (error) {
            toast.error('Could not save measurements.');
            void loadAll();
          } else {
            toast.success('Measurements saved');
          }
        })();
      },
      recordWorkout: (planName, minutes, date) => {
        const sessionId = createUuid();
        const session: SessionRecord = {
          id: sessionId,
          planName,
          date,
          durationSeconds: minutes * 60,
          setsDone: 0,
          setsTotal: 0,
          calories: Math.round(minutes * 5),
          records: [],
        };
        const nextSessions = [session, ...cacheRef.current.sessions].sort((first, second) => second.date.localeCompare(first.date));
        setSessions(nextSessions);
        void (async () => {
          const {
            data: { session: authSession },
          } = await supabase.auth.getSession();
          const user = authSession?.user;
          if (!user) return;
          await persistCache(user.id, { sessions: nextSessions });
          const sessionRow: Record<string, unknown> = {
            id: sessionId,
            user_id: user.id,
            plan_name: planName.slice(0, 60),
            session_date: date,
            started_at: new Date().toISOString(),
            duration_seconds: minutes * 60,
            calories: session.calories,
            status: 'completed',
          };
          const result = await commitWorkoutSave(user.id, sessionId, sessionRow, []);
          if (result.status === 'saved') toast.success('Workout logged');
          else if (result.status === 'queued') toast.info('Saved on device');
          else {
            toast.error('Could not log workout.');
            void loadAll();
          }
        })();
      },
      getBurnedCalories: (date) =>
        activities.filter((activity) => activity.date === date).reduce((sum, activity) => sum + activity.calories, 0) +
        sessions.filter((session) => session.date === date).reduce((sum, session) => sum + session.calories, 0),
    };
  }, [plans, sessions, schedule, activities, goals, activeWorkout, doneSets, isWorkoutOpen, lastSession, fitnessProfile, weighIns, measurements, loadAll, persistCache, toast]);

  return <FitnessPrototypeContext value={value}>{children}</FitnessPrototypeContext>;
}

export function useFitnessPrototype(): FitnessPrototype {
  const value = use(FitnessPrototypeContext);
  if (!value) throw new Error('useFitnessPrototype must be used inside <FitnessPrototypeProvider>.');
  return value;
}
