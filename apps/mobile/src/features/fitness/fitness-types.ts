export type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core' | 'cardio' | 'flexibility';

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  back: 'Back',
  legs: 'Legs',
  shoulders: 'Shoulders',
  arms: 'Arms',
  core: 'Core',
  cardio: 'Cardio',
  flexibility: 'Flexibility',
};

export type Equipment = 'none' | 'dumbbells' | 'barbell' | 'machine' | 'band';

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  none: 'No equipment',
  dumbbells: 'Dumbbells',
  barbell: 'Barbell',
  machine: 'Machine',
  band: 'Resistance band',
};

/** How a set is measured: repetitions (with optional weight) or time. */
export type ExerciseMeasure = 'reps' | 'time';

export type ExerciseLevel = 'beginner' | 'intermediate' | 'advanced';

export type Exercise = {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  measure: ExerciseMeasure;
  level: ExerciseLevel;
  /** Metabolic equivalent, used to estimate calories burned. */
  metValue: number;
  instructions: string[];
};

export type PlanExercise = {
  exerciseId: string;
  sets: number;
  /** Reps per set when measure is "reps", seconds per set when "time". */
  target: number;
  restSeconds: number;
};

/** Weekday index: Monday = 0 … Sunday = 6. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WEEKDAY_SHORT_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export type WorkoutPlan = {
  id: string;
  name: string;
  /** Days this plan is scheduled on (WBS: weekly workout schedule). */
  weekdays: Weekday[];
  exercises: PlanExercise[];
};

export type SessionSet = {
  /** Reps or seconds, matching the exercise measure. */
  value: number;
  weightKg: number;
  isDone: boolean;
};

export type SessionExercise = {
  exerciseId: string;
  restSeconds: number;
  sets: SessionSet[];
};

export type WorkoutSession = {
  id: string;
  planId: string | null;
  planName: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  caloriesBurned: number;
  exercises: SessionExercise[];
};

export type ActiveWorkout = Omit<WorkoutSession, 'endedAt' | 'durationSeconds' | 'caloriesBurned'>;
