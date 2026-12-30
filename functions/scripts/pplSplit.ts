/** The made-up push / pull / legs training that seedEmulatorTraining.ts writes. */

export interface SeedSet {
  measure: "kg" | "time";
  setType: "warmup" | "normal" | "failure" | "pr";
  value?: string;
  reps?: string;
}

export interface SeedLift {
  /** Lower case, as the app stores names. */
  activity: string;
  /** Kilograms in the first week, or seconds without `reps`. */
  start: number;
  /** Added every second week. */
  step: number;
  /** Target reps, lowest and highest. Left out for a timed exercise. */
  reps?: readonly [number, number];
  sets: number;
  notes?: string;
}

export type LabelKey = "push" | "pull" | "legs";

export const LABELS: Record<LabelKey, { label: string; description: string }> = {
  push: { label: "💪", description: "Push" },
  pull: { label: "🎣", description: "Pull" },
  legs: { label: "🦵", description: "Legs" },
};

export interface SeedDay {
  label: LabelKey;
  lifts: readonly SeedLift[];
}

const PUSH_A: SeedDay = {
  label: "push",
  lifts: [
    { activity: "bench press", start: 70, step: 2.5, reps: [6, 8], sets: 4, notes: "Pause on the chest" },
    { activity: "incline dumbbell press", start: 24, step: 2, reps: [8, 10], sets: 3 },
    { activity: "cable fly", start: 15, step: 1.25, reps: [12, 15], sets: 3 },
    { activity: "lateral raise", start: 8, step: 1, reps: [12, 15], sets: 4 },
    { activity: "triceps pushdown", start: 25, step: 2.5, reps: [10, 12], sets: 3 },
  ],
};

const PULL_A: SeedDay = {
  label: "pull",
  lifts: [
    { activity: "deadlift", start: 110, step: 5, reps: [4, 6], sets: 3, notes: "Reset every rep" },
    { activity: "lat pulldown", start: 55, step: 2.5, reps: [8, 10], sets: 3 },
    { activity: "seated cable row", start: 50, step: 2.5, reps: [10, 12], sets: 3 },
    { activity: "face pull", start: 17.5, step: 1.25, reps: [15, 20], sets: 3 },
    { activity: "barbell curl", start: 27.5, step: 1.25, reps: [8, 10], sets: 3 },
  ],
};

const LEGS_A: SeedDay = {
  label: "legs",
  lifts: [
    { activity: "squat", start: 90, step: 5, reps: [5, 7], sets: 4, notes: "Belt from the second set" },
    { activity: "romanian deadlift", start: 75, step: 2.5, reps: [8, 10], sets: 3 },
    { activity: "leg press", start: 140, step: 10, reps: [10, 12], sets: 3 },
    { activity: "standing calf raise", start: 60, step: 5, reps: [12, 15], sets: 4 },
    { activity: "plank", start: 45, step: 5, sets: 3 },
  ],
};

const PUSH_B: SeedDay = {
  label: "push",
  lifts: [
    { activity: "overhead press", start: 42.5, step: 1.25, reps: [6, 8], sets: 4 },
    { activity: "dumbbell bench press", start: 28, step: 2, reps: [8, 10], sets: 3 },
    { activity: "lateral raise", start: 8, step: 1, reps: [12, 15], sets: 4 },
    { activity: "overhead triceps extension", start: 20, step: 1.25, reps: [10, 12], sets: 3 },
  ],
};

const PULL_B: SeedDay = {
  label: "pull",
  lifts: [
    { activity: "barbell row", start: 60, step: 2.5, reps: [6, 8], sets: 4 },
    { activity: "chest supported row", start: 22, step: 2, reps: [10, 12], sets: 3 },
    { activity: "rear delt fly", start: 7, step: 1, reps: [12, 15], sets: 3 },
    { activity: "hammer curl", start: 14, step: 1, reps: [10, 12], sets: 3 },
  ],
};

const LEGS_B: SeedDay = {
  label: "legs",
  lifts: [
    { activity: "front squat", start: 65, step: 2.5, reps: [6, 8], sets: 4 },
    { activity: "bulgarian split squat", start: 16, step: 2, reps: [8, 10], sets: 3 },
    { activity: "lying leg curl", start: 35, step: 2.5, reps: [10, 12], sets: 3 },
    { activity: "leg extension", start: 45, step: 2.5, reps: [12, 15], sets: 3 },
  ],
};

/** Monday to Sunday. Null is a rest day. */
export const TRAINING_WEEK: readonly (SeedDay | null)[] = [
  PUSH_A,
  PULL_A,
  LEGS_A,
  PUSH_B,
  PULL_B,
  LEGS_B,
  null,
];

export interface SeedProgram {
  id: string;
  name: string;
  days: readonly (SeedDay | null)[];
}

/** The first one is followed, and its days are those of TRAINING_WEEK. */
export const PROGRAMS: readonly SeedProgram[] = [
  { id: "seed-ppl-6", name: "Push Pull Legs, 6 Days", days: TRAINING_WEEK },
  {
    id: "seed-ppl-3",
    name: "Push Pull Legs, 3 Days",
    days: [PUSH_A, null, PULL_A, null, LEGS_A, null, null],
  },
];

/** A few missed sessions, so that the calendar looks like a real one. */
export const isMissed = (week: number, weekday: number): boolean =>
  (weekday === 5 && week % 3 === 1) || (weekday === 3 && week % 5 === 2);

/** Every fourth week the last set of a session's first lift is a record. */
const isRecordWeek = (week: number): boolean => week % 4 === 3;

/** The sets of one lift, a little heavier every second week. */
export function loggedSets(lift: SeedLift, week: number, isMain: boolean): SeedSet[] {
  const load = lift.start + Math.floor(week / 2) * lift.step;
  const { reps } = lift;
  if (!reps) {
    return Array.from({ length: lift.sets }, (_, index) => ({
      measure: "time",
      setType: "normal",
      value: String(load - index * 5),
    }));
  }

  const [low, high] = reps;
  // The second week at a weight goes better than the first.
  const best = week % 2 === 0 ? high - 1 : high;
  const working = Array.from({ length: lift.sets }, (_, index): SeedSet => {
    const isLast = index === lift.sets - 1;
    const lastType = isMain && isRecordWeek(week) ? "pr" : isMain ? "normal" : "failure";
    return {
      measure: "kg",
      setType: isLast ? lastType : "normal",
      value: String(load),
      reps: String(Math.max(low, best - index)),
    };
  });
  const warmup: SeedSet = {
    measure: "kg",
    setType: "warmup",
    value: String(Math.round((load * 0.5) / 2.5) * 2.5),
    reps: "10",
  };
  return isMain ? [warmup, ...working] : working;
}

/** A program holds rep targets only, never weights. */
export const plannedSets = ({ reps, sets }: SeedLift): SeedSet[] =>
  Array.from({ length: sets }, () =>
    reps
      ? { measure: "kg", setType: "normal", reps: reps.join("-") }
      : { measure: "time", setType: "normal" },
  );
